"""
query_expansion.py — Domain-aware query expansion for policy retrieval.

Before embedding a user query, this service expands it with policy-specific
synonyms and related terms. This improves retrieval recall: a student asking
"can I sit for exams?" will also match passages that say "eligible to appear
for examination" — bridging the vocabulary gap between user language and
official policy language.

Design choices:
- Fully deterministic — no ML model needed, no external calls.
- Limited expansion (max 5 new terms) to avoid diluting the query vector.
- Returns both the expanded query AND the list of terms added,
  so the UI can show the user exactly what was searched.
"""
from __future__ import annotations
from typing import List, Tuple

# ─── Synonym Groups ────────────────────────────────────────────────────────────
# Each sub-list is a set of terms that are semantically equivalent or closely
# related in the university policy domain. If any member of a group appears in
# the query, up to 2 additional members are added to the expanded query.

_SYNONYM_GROUPS: List[List[str]] = [
    # Attendance
    ["attendance", "present", "absent", "absenteeism", "attendance record", "attending classes"],
    # Percentage/Threshold
    ["percent", "percentage", "%", "threshold", "minimum requirement", "proportion", "fraction"],
    # Examinations
    ["examination", "exam", "end-semester", "ESE", "assessment", "semester exam", "appear for"],
    # Fees
    ["fee", "fees", "charge", "charges", "payment", "amount", "cost", "penalty charge"],
    # Eligibility
    ["eligible", "eligibility", "qualify", "qualified", "permitted", "allowed", "entitled", "permitted to appear"],
    # Leave
    ["leave", "absent", "absence", "exemption", "excuse", "approved absence", "leave of absence"],
    # Medical
    ["medical", "health", "illness", "sick", "sickness", "hospital", "physician", "medical certificate", "MERC"],
    # Scholarship
    ["scholarship", "merit", "financial aid", "stipend", "award", "merit award", "need-based"],
    # Hostel
    ["hostel", "dormitory", "residence", "accommodation", "hostel room", "hostel block"],
    # Library
    ["library", "book", "borrowing", "borrow", "lending", "book loan", "library card"],
    # Probation/Suspension
    ["probation", "academic warning", "suspended", "detained", "academic suspension", "academic standing"],
    # Supplementary exam
    ["supplementary", "repeat examination", "backlog", "re-appear", "make-up exam", "second attempt"],
    # Misconduct
    ["misconduct", "academic integrity", "plagiarism", "cheating", "unfair means", "malpractice"],
    # Grievance
    ["grievance", "complaint", "appeal", "dispute", "redressal", "petition"],
    # Course/Registration
    ["course", "subject", "registration", "enrollment", "enrolled", "course registration"],
    # Grades
    ["grade", "marks", "score", "CGPA", "GPA", "result", "grading", "points"],
    # Curfew
    ["curfew", "entry time", "lockout", "gates closing", "hostel timings"],
    # Visitors
    ["visitor", "visitors", "guest", "guests", "outsiders", "non-residents"],
    # Books/Borrow limits
    ["borrow limit", "borrowing limit", "maximum books", "books at a time"],
    # Refund
    ["refund", "reimbursement", "fee reversal", "money back", "returned amount"],
]


def expand_query(query: str) -> Tuple[str, List[str]]:
    """
    Expand a user query with domain-relevant policy vocabulary.

    For each synonym group where any member appears in the query,
    adds up to 2 additional terms from that group that aren't already present.
    Total expansion is capped at 5 terms to avoid over-diluting the query vector.

    Args:
        query: The original user question string.

    Returns:
        A tuple of:
        - expanded_query: The query with extra terms appended (or original if no expansion)
        - added_terms: The list of terms that were appended (empty if no expansion)

    Example:
        >>> expand_query("What attendance percentage is required?")
        ("What attendance percentage is required? present absent exam end-semester",
         ["present", "absent", "exam", "end-semester"])
    """
    query_lower = query.lower()
    added_terms: List[str] = []
    matched_group_indices: set = set()

    for idx, group in enumerate(_SYNONYM_GROUPS):
        if idx in matched_group_indices:
            continue

        # Check if any term from this group appears in the query
        if any(term in query_lower for term in group):
            matched_group_indices.add(idx)

            # Add up to 2 new terms from this group that aren't already in the query
            new_for_group = 0
            for term in group:
                if term not in query_lower and new_for_group < 2:
                    added_terms.append(term)
                    new_for_group += 1

        # Cap total expansion at 5 terms
        if len(added_terms) >= 5:
            break

    added_terms = added_terms[:5]

    if added_terms:
        expanded = f"{query} {' '.join(added_terms)}"
    else:
        expanded = query

    return expanded, added_terms
