"""Run both local evaluation suites. Never imported by the application."""

import json, os, sys, logging
from pathlib import Path

os.environ["INCLUDE_UPLOADS"]="0"
root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
os.environ.update(
    LLM_PROVIDER="mock",
    EMBEDDING_PROVIDER="tfidf",
    INSUFFICIENT_THRESHOLD="0.35",
    TOP_K="5",
)
logging.disable(logging.INFO)
from app.services.pipeline import RulebookPipeline

p = RulebookPipeline()
p.initialize(root / "data/corpus", root / "data/processed/index.pkl")


def load(n):
    return json.loads((root / "data/evaluation" / n).read_text(encoding="utf8"))


for kind, group in load("eval_dataset.json").items():
    if not isinstance(group, list):
        continue
    score = 0
    for item in group:
        r = p.ask(item["question"])
        correct = r.response_type == item["expected_type"]
        score += correct
        if not correct or "--verbose" in sys.argv:
            print(
                item["id"],
                r.response_type,
                r.evidence[0].section_title if r.evidence else "-",
            )
    print(kind, score, len(group))
checks = load("desk_checks.json")
passed = 0
for question, expected, terms in checks:
    r = p.ask(question)
    text = " ".join(e.text for e in r.evidence[:2]).lower()
    ok = expected == r.response_type and all(
        t.lower() in text for t in terms.split("|")
    )
    passed += ok
    print("PASS" if ok else "FAIL", r.response_type, question)
print("Extra checks", passed, len(checks))
