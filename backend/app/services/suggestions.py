"""
suggestions.py — Deterministic follow-up question generator.

After each Q&A response, generates up to 4 relevant follow-up questions
based on the topics detected in the retrieved evidence and the response type.

Design:
- Fully deterministic — no ML, no external calls
- Topic-detected from retrieved section titles/text
- Response-type-aware (CONFLICTING gets "which rule applies?" style questions)
- Returns at most 4 questions to avoid overwhelming the UI
"""
from __future__ import annotations
from typing import List, Optional
from app.models.schemas import EvidenceItem

# ─── Topic → Question Bank ─────────────────────────────────────────────────────
# Each key is a topic keyword (matched case-insensitively against evidence text).
# Values are lists of follow-up questions relevant to that topic.

_TOPIC_QUESTIONS: dict[str, list[str]] = {
    "attendance": [
        "What happens if a student's attendance falls below the minimum requirement?",
        "Are there any exemptions to the attendance requirement?",
        "How is attendance calculated for subjects with practicals?",
        "Can a student appeal against being marked absent?",
        "What is the procedure to apply for a medical attendance exemption?",
    ],
    "examination": [
        "What documents are required to appear for the examination?",
        "What is the procedure for applying for re-evaluation of answer sheets?",
        "Are supplementary examinations available for all subjects?",
        "What are the consequences of failing the end-semester examination?",
        "What is the policy on late admission to the examination hall?",
    ],
    "fee": [
        "What is the deadline for fee payment each semester?",
        "Is there a late fee penalty for delayed payments?",
        "What fees are refundable if a student withdraws?",
        "Are there any fee concessions available for economically weaker students?",
        "How can a student apply for a fee installment plan?",
    ],
    "scholarship": [
        "What is the minimum CGPA required to retain a merit scholarship?",
        "How does financial aid interact with merit scholarships?",
        "When are scholarship disbursements made each semester?",
        "What happens to a scholarship if a student is placed on academic probation?",
        "Is there a scholarship available for students with sports achievements?",
    ],
    "hostel": [
        "What is the procedure for applying for hostel accommodation?",
        "Are co-ed hostels available on campus?",
        "What items are prohibited inside the hostel premises?",
        "What is the policy on hostel room changes?",
        "Can day scholars stay overnight in the hostel?",
    ],
    "library": [
        "How can a student renew borrowed books?",
        "What is the fine for overdue library books?",
        "Can postgraduate students borrow more books than undergraduates?",
        "Is inter-library loan available for research students?",
        "What is the policy on lost or damaged library books?",
    ],
    "probation": [
        "How long does academic probation last?",
        "Can a student on probation appear for the end-semester examination?",
        "What steps can a student take to be removed from probation?",
        "Does academic probation affect scholarship eligibility?",
        "Is probation recorded permanently on the academic transcript?",
    ],
    "misconduct": [
        "What is the appeals process for academic misconduct decisions?",
        "What constitutes plagiarism under university policy?",
        "Are first-time offenders treated differently from repeat offenders?",
        "Can a student be expelled for academic misconduct?",
        "What evidence is required to report an academic integrity violation?",
    ],
    "grievance": [
        "What is the timeline for the university to respond to a grievance?",
        "Can a student escalate a grievance to a higher authority?",
        "Is there a student ombudsperson available for dispute resolution?",
        "Are grievance proceedings confidential?",
        "Can a group of students file a collective grievance?",
    ],
    "medical": [
        "Which medical conditions are recognized for attendance exemptions?",
        "Who is authorized to issue a valid medical certificate?",
        "What is the deadline to submit a medical certificate after an absence?",
        "Does a medical exemption guarantee examination eligibility?",
        "Is there a medical insurance scheme for students?",
    ],
    "supplementary": [
        "How many subjects can a student appear for in the supplementary examination?",
        "Is the supplementary exam fee refundable if a student passes?",
        "Are supplementary exam marks capped compared to regular exam marks?",
        "What is the maximum number of attempts allowed for a supplementary exam?",
        "Does passing a supplementary exam affect CGPA calculation?",
    ],
    "grade": [
        "What is the minimum CGPA required for degree completion?",
        "How are letter grades converted to GPA points?",
        "Can a student repeat a course to improve their grade?",
        "Is there a policy on grade rounding or normalization?",
        "How does incomplete (I) grade affect overall CGPA?",
    ],
}

# Generic fallback questions for INSUFFICIENT responses
_INSUFFICIENT_FALLBACKS = [
    "What policy documents govern this area?",
    "Which office should a student contact for this query?",
    "Is there a formal procedure to request a policy clarification?",
    "Where can the complete rulebook be accessed online?",
]

# Generic questions for CONFLICTING responses
_CONFLICT_FOLLOWUPS = [
    "Which rule takes precedence when there is a conflict?",
    "Has the university issued a circular clarifying this contradiction?",
    "What should a student do if two policies seem to contradict each other?",
    "Can a student request a formal ruling from the Dean's office?",
]


def generate_suggestions(
    evidence: List[EvidenceItem],
    response_type: str,
    original_question: str,
) -> List[str]:
    """
    Generate up to 4 follow-up question suggestions.

    Args:
        evidence: Retrieved evidence items (used for topic detection).
        response_type: "SUPPORTED", "CONFLICTING", or "INSUFFICIENT".
        original_question: The user's original question (to avoid exact duplicates).

    Returns:
        A list of up to 4 follow-up question strings.
    """
    suggestions: List[str] = []
    seen: set[str] = set()
    original_lower = original_question.lower()

    # Build a text blob from all evidence for topic matching
    evidence_text = " ".join(
        f"{ev.section_title} {ev.text}" for ev in evidence
    ).lower()

    # For CONFLICTING: prepend conflict-specific follow-ups
    if response_type == "CONFLICTING":
        for q in _CONFLICT_FOLLOWUPS:
            if q.lower() not in seen and q.lower() != original_lower:
                suggestions.append(q)
                seen.add(q.lower())
            if len(suggestions) >= 2:
                break

    # For INSUFFICIENT: use generic fallbacks
    if response_type == "INSUFFICIENT":
        for q in _INSUFFICIENT_FALLBACKS:
            if q.lower() not in seen and q.lower() != original_lower:
                suggestions.append(q)
                seen.add(q.lower())
            if len(suggestions) >= 4:
                break
        return suggestions[:4]

    # Topic-based questions
    for topic, questions in _TOPIC_QUESTIONS.items():
        if topic in evidence_text:
            for q in questions:
                if len(suggestions) >= 4:
                    break
                if q.lower() not in seen and q.lower() != original_lower:
                    suggestions.append(q)
                    seen.add(q.lower())
        if len(suggestions) >= 4:
            break

    return suggestions[:4]
