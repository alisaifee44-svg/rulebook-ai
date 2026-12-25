"""Score a separately authored corpus and questions. Never train or fit on labels."""

from pathlib import Path
import os, sys, json, argparse, tempfile, time

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
parser = argparse.ArgumentParser()
parser.add_argument("suite", type=Path)
parser.add_argument("--mode", choices=["hybrid", "classic"], default="hybrid")
parser.add_argument("--out", type=Path)
args = parser.parse_args()
os.environ.update(
    SEARCH_MODE=args.mode,
    INCLUDE_UPLOADS="0",
    LLM_PROVIDER="mock",
    EMBEDDING_PROVIDER="tfidf",
    RERANKER_MODEL="",
    TOP_K="5",
)
from app.services.pipeline import RulebookPipeline

suite = json.loads(args.suite.read_text(encoding="utf8"))
pipeline = RulebookPipeline()
with tempfile.TemporaryDirectory() as folder:
    pipeline.initialize(args.suite.parent / suite["corpus"], Path(folder) / "index.pkl")
    results = []
    for case in suite["cases"]:
        start = time.perf_counter()
        r = pipeline.ask(case["question"])
        evidence = " ".join(e.text for e in r.evidence[:3]).casefold()
        results.append(
            dict(
                question=case["question"],
                expected=case["type"],
                actual=r.response_type,
                label_ok=r.response_type == case["type"],
                answer_ok=all(
                    s.casefold() in r.answer.casefold() for s in case.get("answer", [])
                ),
                passages_ok=all(
                    s.casefold() in evidence for s in case.get("evidence", [])
                ),
                ms=round((time.perf_counter() - start) * 1000, 1),
            )
        )
summary = dict(
    mode=args.mode,
    n=len(results),
    classes=sum(x["label_ok"] for x in results),
    all_checks=sum(
        x["label_ok"] and x["answer_ok"] and x["passages_ok"] for x in results
    ),
)
print(summary)
if args.out:
    args.out.write_text(
        json.dumps(
            dict(summary=summary, results=results), indent=2, ensure_ascii=False
        ),
        encoding="utf8",
    )
