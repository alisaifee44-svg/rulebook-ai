"""
contradiction.py — Contradiction detection layer.
Combines deterministic pattern analysis with structured LLM verification.
The LLM is asked to return structured JSON — prose is NOT used to control application state.
"""
from __future__ import annotations
import logging
import re
from typing import List, Optional, Tuple

from app.models.schemas import EvidenceItem, ConflictDetail

logger = logging.getLogger(__name__)

# Threshold for semantic similarity between two passages to consider them
# as candidates for conflict (if they're too dissimilar, they can't conflict
# on the same topic).
CONFLICT_CANDIDATE_THRESHOLD = 0.60

# Keywords that indicate quantitative rules — useful for pattern-based detection
# Match numbers with units — two patterns:
#   1) value THEN unit: "75%", "500 rupees", "14 days"
#   2) unit THEN value: "Rs. 500", "INR 500" (Indian currency written before amount)
NUMERIC_RULE_RE = re.compile(
    r'(?:(?<![\d])(\d+(?:\.\d+)?)\s*(%|percent|rupees?|days?|hours?|weeks?|months?|credits?)(?![\d]))'
    r'|(?:(rs\.?|rupees?|inr|₹)\s*\.?\s*(\d+(?:\.\d+)?))',
    re.IGNORECASE
)

# Keywords that mark threshold/eligibility statements
ELIGIBILITY_KEYWORDS = [
    "minimum", "at least", "must maintain", "required", "eligible",
    "threshold", "not below", "no less than", "no fewer than",
    "must not fall below", "maximum", "up to", "not more than",
    "cannot exceed", "shall be", "must be", "is required",
]


def _has_numeric_rule(text: str) -> bool:
    """True if the text contains a numeric policy rule."""
    return bool(NUMERIC_RULE_RE.search(text))


def _extract_numbers(text: str) -> list:
    """
    Extract (value, unit) pairs from text.
    Handles both 'value unit' (75%) and 'unit value' (Rs. 500) formats.
    Returns list of (value_str, unit_str) tuples.
    """
    results = []
    for m in NUMERIC_RULE_RE.finditer(text):
        val1, unit1, unit2, val2 = m.group(1), m.group(2), m.group(3), m.group(4)
        if val1 and unit1:
            results.append((val1, unit1.lower()))
        elif unit2 and val2:
            results.append((val2, unit2.lower()))
    return results


def _has_eligibility_statement(text: str) -> bool:
    lower = text.lower()
    return any(kw in lower for kw in ELIGIBILITY_KEYWORDS)


def _are_same_topic(ev_a: EvidenceItem, ev_b: EvidenceItem) -> bool:
    """
    Determine if two evidence items are about the same topic.
    Uses section proximity and keyword overlap.
    """
    # Same document and close section numbers → likely same topic
    if ev_a.document == ev_b.document:
        return True

    # Keyword overlap heuristic
    words_a = set(ev_a.text.lower().split())
    words_b = set(ev_b.text.lower().split())
    shared = words_a & words_b
    # Remove stop words
    stop = {"the", "a", "an", "is", "are", "was", "were", "of", "in", "to",
            "and", "or", "for", "with", "that", "this", "it", "be", "may",
            "shall", "will", "must", "not", "by", "on", "at", "from", "as",
            "student", "students", "university", "demo"}
    shared -= stop
    return len(shared) >= 5


def find_conflict_candidates(evidence: List[EvidenceItem]) -> List[Tuple[EvidenceItem, EvidenceItem]]:
    """
    Identify pairs of evidence items that may be in conflict.
    A pair is a conflict candidate if:
    1. Both contain numeric rules or eligibility statements.
    2. They share topical overlap.
    3. Their numeric values differ.
    """
    candidates: List[Tuple[EvidenceItem, EvidenceItem]] = []

    for i in range(len(evidence)):
        for j in range(i + 1, len(evidence)):
            a = evidence[i]
            b = evidence[j]

            # Skip if from same chunk (can't conflict with itself)
            if a.chunk_id == b.chunk_id:
                continue

            # Both must contain numeric rules or eligibility statements
            a_has_rule = _has_numeric_rule(a.text) or _has_eligibility_statement(a.text)
            b_has_rule = _has_numeric_rule(b.text) or _has_eligibility_statement(b.text)

            if not (a_has_rule and b_has_rule):
                continue

            # Check for numeric disagreement
            nums_a = set(_extract_numbers(a.text))
            nums_b = set(_extract_numbers(b.text))

            # If both have numbers and they differ, potential conflict
            numeric_conflict = any(unit == other and value != second for value,unit in nums_a - nums_b for second,other in nums_b - nums_a)

            # Topic overlap check
            same_topic = _are_same_topic(a, b)

            if numeric_conflict and same_topic:
                candidates.append((a, b))

    return candidates


def build_conflict_details(
    candidates: List[Tuple[EvidenceItem, EvidenceItem]],
    llm_analysis: Optional[List[dict]] = None
) -> List[ConflictDetail]:
    """
    Convert candidate pairs into ConflictDetail objects.
    Uses LLM analysis if provided, otherwise uses deterministic rules.
    """
    conflicts: List[ConflictDetail] = []

    if llm_analysis:
        # Use LLM-provided structured analysis
        for item in llm_analysis:
            if not item.get("is_conflict"):
                continue
            # Find the matching candidate pair
            sec_a = item.get("section_a", "")
            sec_b = item.get("section_b", "")
            # Try to find matching evidence items
            ev_a = ev_b = None
            for a, b in candidates:
                if (a.section == sec_a or sec_a in a.section_title or sec_a in a.text[:100]):
                    ev_a = a
                if (b.section == sec_b or sec_b in b.section_title or sec_b in b.text[:100]):
                    ev_b = b
                if ev_a and ev_b:
                    break
            # Fallback to first candidate pair
            if not ev_a and candidates:
                ev_a, ev_b = candidates[0]

            if ev_a and ev_b:
                conflicts.append(ConflictDetail(
                    section_a=ev_a.section or sec_a,
                    section_b=ev_b.section or sec_b,
                    document_a=ev_a.document,
                    document_b=ev_b.document,
                    text_a=ev_a.text,
                    text_b=ev_b.text,
                    explanation=item.get("explanation", "Conflicting rules detected."),
                    precedence_found=item.get("precedence_found", False),
                    precedence_rule=item.get("precedence_rule"),
                ))
    else:
        # Deterministic fallback
        for a, b in candidates:
            nums_a = _extract_numbers(a.text)
            nums_b = _extract_numbers(b.text)
            explanation = (
                f"Both passages address the same policy area but specify different values. "
                f"Passage from §{a.section or a.section_title} specifies {nums_a}, "
                f"while §{b.section or b.section_title} specifies {nums_b}. "
                f"The rulebook does not establish which provision takes precedence."
            )
            conflicts.append(ConflictDetail(
                section_a=a.section,
                section_b=b.section,
                document_a=a.document,
                document_b=b.document,
                text_a=a.text,
                text_b=b.text,
                explanation=explanation,
                precedence_found=False,
            ))

    return conflicts
