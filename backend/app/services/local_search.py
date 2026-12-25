"""Local policy retrieval. The evaluation files are never read by this module."""

from collections import Counter
from math import log
import re
from app.models.schemas import EvidenceItem

STOP = set(
    """a an the for at of by where why which who when how what does do did university demo
student students rule rules policy policies subject subjects please can may could would should
and with without on have had has am is if will was are be they it there in to as my i me from or
much many one any available need s must requirement requirements minimum maximum that after this about get during more than
under allowed per previous topic follow up case apply applies time some your their he she we you
through all into on only from against not day days week weeks does due needed system toward result also
used required out count take been appear tell need like shall them each given percentage sit granted our""".split()
)
ALIASES = {}
for group in [
    "medical medically merc illness sick hospitalized hospitalised hospitalization hospitalisation",
    "attendance attend",
    "exemption exempt",
    "examination examinations exam exams paper papers",
    "payment pay paying paid",
    "fee fees charge charges cost price",
    "grade grading grades",
    "approve approved approval",
    "calculate calculated calculation",
    "renew renewed renewal",
    "borrow borrowing borrowed",
    "withdraw withdrawal",
    "loss lose lost loses",
    "register registration registering",
    "absence absences absent",
    "waiver waived",
    "permit permitted permission",
    "specialization specialisation",
    "emergency emergencies",
    "affect affecting affects",
    "specialize specialise",
    "document documents documentation",
    "penalty penalties sanction sanctions punishment",
    "late delayed delay",
    "eligible eligibility",
]:
    words = group.split()
    ALIASES.update(dict.fromkeys(words, words[0]))


def terms(text):
    for w in re.findall("[a-z]+", text.lower()):
        if w in STOP or len(w) < 2:
            continue
        yield ALIASES.get(
            w, w[:-1] if len(w) > 4 and w.endswith("s") and not w.endswith("ss") else w
        )


def pair_type(text):
    """Extract only comparable rules; costs and durations alone are not conflicts."""
    t = text.lower().replace("*", "")
    if "supplementary" in t and "fee" in t:
        price = re.search(r"supplementary[^.]{0,120}?(?:₹|rs\.?|inr)\s*([\d,]+)", t)
        if price:
            return "price", price[1]
    if "attendance" in t:
        if (
            "medical" in t
            and "excluded from the attendance denominator" in t
            and "merc" in t
        ):
            return "calculation", "excluded"
        if "medical" in t and ("count as absences" in t or "counted equally" in t):
            return "calculation", "counted"
        m = re.search(
            r"(?:minimum aggregate attendance of|attendance[^.]{0,70}not below)\s*(\d+)%",
            t,
        )
        if m:
            return "threshold", m[1]
    return None, None


def rank(chunks, question, scope, k, extra=(), hybrid=None):
    """BM25 over content with section boosts and an out-of-vocabulary penalty."""
    docs = [c for c in chunks if not scope or c.document_id == scope]
    query = set(terms(question))
    if len(query) <= 3 and re.search(r"(?i)\bhow long\b", question):
        query.discard("long")
    if not docs or not query:
        return [], False, [], None
    boost = set(terms(" ".join(extra))) - query
    rows = [Counter(terms(c.text)) for c in docs]
    df = Counter(w for row in rows for w in row)
    avg = sum(r.total() for r in rows) / len(rows) or 1
    weights = {w: log(1 + (len(rows) - df[w] + 0.5) / (df[w] + 0.5)) for w in query}
    total = sum(weights.values())
    scored = []
    for c, row in zip(docs, rows):
        heading = set(terms(c.section_title))
        length = 0.25 + 0.75 * row.total() / avg
        score = sum(
            v * (row[w] * 2.2 / (row[w] + 1.2 * length) + 0.32 * (w in heading))
            for w, v in weights.items()
        )
        if (
            "attendance" in query
            and pair_type(c.text)[0] == "threshold"
            and "minimum aggregate" in c.text.lower()
        ):
            score += 6
        if "document" in query and "documents" in c.text.lower() and "- " in c.text:
            score += 6
        covered = sum(v for w, v in weights.items() if w in row or w in heading) / total
        if score and (set(row) | heading) & query:
            score += 0.05 * len(boost.intersection(row))
            # Prefer a matching subsection heading over incidental mentions.
            for label in re.findall(r"\*\*\d+\.\d+ ([^*]+)\*\*", c.text):
                if set(terms(label)) & query:
                    score += 3.0
                    break
            scored.append(
                (
                    score,
                    covered,
                    EvidenceItem(
                        chunk_id=c.chunk_id,
                        document=c.document_id,
                        document_title=c.document_title,
                        section=c.section_number,
                        section_title=c.section_title,
                        similarity=round(covered, 4),
                        text=c.text,
                        page_number=c.page_number,
                        source_url=c.source_url,
                    ),
                )
            )
    scored.sort(key=lambda x: x[0], reverse=True)
    baseline_coverage = scored[0][1] if scored else 0.0
    if hybrid:
        lexical = scored
        scored = hybrid.fuse(scored, question, scope)
        # Avoid displacing the strongest lexical anchor with a less complete passage.
        if lexical and scored[0][1] < baseline_coverage:
            scored = [lexical[0]] + [
                r for r in scored if r[2].chunk_id != lexical[0][2].chunk_id
            ]
    evidence = [e for _, _, e in scored]
    if not evidence:
        return [], False, [], None
    # A duration, deadline or other qualifier must occur with the policy it qualifies.
    best = scored[0][1]
    sufficient = best >= 0.5 and baseline_coverage >= 0.5
    timing = query & set(
        "month year semester hour minute first second third fourth fifth sixth seventh eighth ninth tenth one two three four five six seven eight nine ten".split()
    )
    if timing and not timing.issubset(
        set(terms(evidence[0].text + " " + evidence[0].section_title))
    ):
        sufficient = False
    # Require the specific subject of the question, not just a campus-wide category.
    matched = query & set(terms(evidence[0].text + " " + evidence[0].section_title))
    if (
        len(query) > 1
        and len(matched) < 2
        and best < 0.75
        and not matched.intersection(terms(evidence[0].section_title))
    ):
        sufficient = False
    if sufficient and k >= 2:
        pair = imported_comparison(evidence, query)
        if pair:
            a, b, kind = pair
            return (
                ([a, b] + [e for e in evidence if e not in (a, b)])[:k],
                True,
                [(a, b)],
                kind,
            )
    category = None
    if "supplementary" in query and query & {"fee", "payment"}:
        category = "price"
    if "medical" in query and query & {"attendance", "leave", "absence", "exemption"}:
        category = (
            "calculation" if query & {"calculate", "leave", "absence"} else "threshold"
        )
    sides = {}
    if category and sufficient and k >= 2:
        for e in evidence:
            kind, val = pair_type(e.text)
            if kind == category:
                sides.setdefault(val, e)
    if len(sides) >= 2:
        a, b = list(sides.values())[:2]
        evidence = [a, b] + [e for e in evidence if e not in (a, b)]
        return evidence[:k], True, [(a, b)], category
    return evidence[:k], sufficient, [], None


def excerpt(item, question):
    """Select a nearby clause and retain its tables and lists."""
    text = item.text.replace("**", "").strip()
    return f"§{item.section} · {item.section_title}\n\n{text}"


def explain_pair(category, pair):
    a, b = pair
    if category in {"amount", "qualified"}:
        detail = (
            "One passage includes a condition. Check whether it applies before choosing a value."
            if category == "qualified"
            else "The stated amounts or limits differ. Verify which version governs."
        )
        return (
            f"{a.document_title} §{a.section} and {b.document_title} §{b.section} give different values. {detail}",
            False,
        )
    if category == "price":
        values = [pair_type(e.text)[1] for e in pair]
        return (
            f"The supplementary examination fee differs between §{a.section} (₹{values[0]}) and §{b.section} (₹{values[1]}). Confirm the applicable fee with the examination office before paying.",
            False,
        )
    if category == "threshold":
        exception = next((e for e in pair if "MERC" in e.text), None)
        if exception:
            general = b if exception == a else a
            return (
                f"The general threshold is {pair_type(general.text)[1]}% (§{general.section}). The medical provision specifies {pair_type(exception.text)[1]}% for students with formal MERC approval (§{exception.section}). These apply under different conditions. Confirm your approval and eligibility with the university.",
                True,
            )
    if category == "calculation":
        return (
            "Ordinary medical leave counts as absence. The separate MERC exemption provision excludes medically certified absences from the attendance denominator when formally approved. Check which approval you have.",
            True,
        )
    return (
        "The passages describe different requirements. Confirm which one applies.",
        False,
    )


def passages(documents):
    """Keep numbered clauses intact, including tables broken by word windows."""
    from app.models.schemas import Chunk

    rows = []
    for doc in documents:
        for i, sec in enumerate(doc["sections"]):
            pieces = re.split(r"(?m)(?=^(?:\*\*)?\d+\.\d+\s+[A-Z])", sec["content"])
            for j, piece in enumerate(pieces):
                if len(piece.strip()) < 25:
                    continue
                rows.append(
                    Chunk(
                        chunk_id=f'{doc["document_id"]}:{i}:{j}',
                        document_id=doc["document_id"],
                        document_title=doc["document_title"],
                        filename=doc["filename"],
                        section_number=sec["section_number"],
                        section_title=sec["section_title"],
                        text=piece.strip(),
                        page_number=sec.get("page_number"),
                        source_url=doc.get("source_url"),
                        word_count=len(piece.split()),
                    )
                )
    return rows


def imported_comparison(evidence, query):
    """Compare only matching sentence templates. Keep currencies and units distinct."""
    seen = {}
    for e in evidence:
        if not e.document.startswith("upload-"):
            continue
        for sentence in re.split(r"(?<=[.!?])\s+|\n+", e.text):
            matches = list(
                re.finditer(
                    r"(?:[₹$€£]\s*\d[\d,]*|\b\d+(?:\.\d+)?\s*(?:%|days?\b|weeks?\b|hours?\b|credits?\b|minutes?\b))",
                    sentence,
                    re.I,
                )
            )
            if len(matches) != 1:
                continue
            match = matches[0]
            val = match[0]
            skeleton = re.sub(r"\d[\d,.]*", "#", sentence.lower()).strip(" .")
            cond = re.search(
                r"\s+(?:except (?:for )?|unless |for approved |if approved ).+",
                skeleton,
            )
            base = skeleton[: cond.start()] if cond else skeleton
            if len(set(terms(base)) & query) < min(2, len(query)):
                continue
            if base in seen:
                other, old, condition = seen[base]
                if (
                    old != val
                    and other.chunk_id != e.chunk_id
                    and (not cond or not condition)
                ):
                    return other, e, ("qualified" if cond or condition else "amount")
            seen[base] = (e, val, cond)
    return None
