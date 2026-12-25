#!/usr/bin/env python3
"""
evaluate.py — Standalone evaluation script.
Run with: python evaluate.py
Tests all question categories and prints accuracy statistics.
"""
import sys
import os
os.environ["INCLUDE_UPLOADS"]="0"
import json
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent / "backend"))
os.chdir(Path(__file__).parent / "backend")

# Load environment
from dotenv import load_dotenv
load_dotenv(Path(__file__).parent / "backend" / ".env")
load_dotenv(Path(__file__).parent / ".env.example")

import logging
logging.basicConfig(level=logging.WARNING)  # quiet during eval

from app.services.pipeline import RulebookPipeline

CORPUS_DIR = Path(__file__).parent / "data" / "corpus"
INDEX_PATH = Path(__file__).parent / "data" / "processed" / "index.pkl"
EVAL_PATH = Path(__file__).parent / "data" / "evaluation" / "eval_dataset.json"

COLORS = {
    "GREEN": "\033[92m",
    "RED": "\033[91m",
    "YELLOW": "\033[93m",
    "BLUE": "\033[94m",
    "BOLD": "\033[1m",
    "RESET": "\033[0m",
    "CYAN": "\033[96m",
}


def colored(text, color):
    return f"{COLORS.get(color, '')}{text}{COLORS['RESET']}"


def print_header():
    print("\n" + "=" * 65)
    print(colored("  UNIVERSITY RULEBOOK AI — AUTOMATED EVALUATION", "BOLD"))
    print("=" * 65)


def print_section(title):
    print(f"\n{colored('─' * 65, 'BLUE')}")
    print(colored(f"  {title}", "BOLD"))
    print(colored("─" * 65, "BLUE"))


def evaluate():
    print_header()

    # Load eval dataset
    if not EVAL_PATH.exists():
        print(colored("ERROR: eval_dataset.json not found.", "RED"))
        sys.exit(1)

    with open(EVAL_PATH) as f:
        eval_data = json.load(f)

    # Initialize pipeline
    print("\nInitializing pipeline...")
    pipeline = RulebookPipeline()
    pipeline.initialize(CORPUS_DIR, INDEX_PATH)
    print(f"  ✓ {pipeline.stats['chunk_count']} chunks indexed")
    print(f"  ✓ LLM provider: {pipeline.llm_provider_name}")

    categories = {
        "SUPPORTED": eval_data.get("supported_questions", []),
        "CONFLICTING": eval_data.get("conflicting_questions", []),
        "INSUFFICIENT": eval_data.get("insufficient_questions", []),
    }

    overall_correct = 0
    overall_total = 0
    category_results = {}

    for cat_name, questions in categories.items():
        print_section(f"{cat_name} QUESTIONS")
        correct = 0
        total = len(questions)
        details = []

        for q in questions:
            try:
                response = pipeline.ask(q["question"])
                is_correct = response.response_type == q["expected_type"]
                if is_correct:
                    correct += 1

                mark = colored("✓", "GREEN") if is_correct else colored("✗", "RED")
                details.append({
                    "id": q["id"],
                    "question": q["question"][:70] + ("..." if len(q["question"]) > 70 else ""),
                    "expected": q["expected_type"],
                    "actual": response.response_type,
                    "correct": is_correct,
                    "confidence": response.confidence,
                    "mark": mark,
                })
            except Exception as e:
                details.append({
                    "id": q["id"],
                    "question": q["question"][:70],
                    "expected": q["expected_type"],
                    "actual": "ERROR",
                    "correct": False,
                    "confidence": 0.0,
                    "mark": colored("E", "YELLOW"),
                    "error": str(e),
                })

        for d in details:
            status = d["mark"]
            conf = f"{d['confidence']:.0%}"
            actual_colored = (
                colored(d["actual"], "GREEN") if d["correct"]
                else colored(d["actual"], "RED")
            )
            print(f"  {status} [{d['id']}] {d['question']}")
            print(f"       Expected: {d['expected']} | Got: {actual_colored} | Conf: {conf}")

        accuracy = correct / total if total > 0 else 0
        category_results[cat_name] = {"correct": correct, "total": total, "accuracy": accuracy}
        overall_correct += correct
        overall_total += total

        acc_colored = colored(f"{accuracy:.0%}", "GREEN" if accuracy >= 0.7 else "RED")
        print(f"\n  Result: {correct}/{total} correct ({acc_colored})")

    # Overall summary
    print("\n" + "=" * 65)
    print(colored("  EVALUATION SUMMARY", "BOLD"))
    print("=" * 65)

    for cat, res in category_results.items():
        bar_len = int(res["accuracy"] * 20)
        bar = "█" * bar_len + "░" * (20 - bar_len)
        acc_str = f"{res['correct']:2d}/{res['total']:2d} ({res['accuracy']:.0%})"
        cat_colored = colored(f"{cat:<12}", "CYAN")
        print(f"  {cat_colored} [{bar}] {acc_str}")

    overall_acc = overall_correct / overall_total if overall_total > 0 else 0
    print(f"\n  {'OVERALL':<12} {overall_correct}/{overall_total} correct")
    overall_colored = colored(f"  ACCURACY: {overall_acc:.1%}", "GREEN" if overall_acc >= 0.7 else "RED")
    print(overall_colored)
    print("=" * 65 + "\n")

    return overall_acc


if __name__ == "__main__":
    accuracy = evaluate()
    sys.exit(0 if accuracy >= 0.5 else 1)
