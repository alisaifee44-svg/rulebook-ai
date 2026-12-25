"""
llm.py — LLM provider abstraction.
Supports OpenAI, Gemini, and Mock (demo) providers.
The LLM is NEVER the source of policy truth — it only reasons over retrieved evidence.
"""
from __future__ import annotations
import os
import json
import logging
import re
from abc import ABC, abstractmethod
from typing import List, Optional

from app.models.schemas import EvidenceItem, ConflictDetail

logger = logging.getLogger(__name__)

# ──────────────────────────── SYSTEM PROMPT ─────────────────────────────

SYSTEM_PROMPT = """You are an evidence-based university policy assistant.

CRITICAL RULES:
1. You may ONLY make claims that are DIRECTLY SUPPORTED by the evidence passages provided.
2. If the evidence is insufficient, say "Insufficient evidence in the provided rulebook."
3. If evidence passages conflict, explicitly report the conflict. Do NOT arbitrarily choose one rule.
4. NEVER use general knowledge to invent university policy.
5. NEVER hallucinate facts, percentages, fees, or rules not present in the evidence.
6. Always cite the section numbers of the passages you use.

You must return a JSON object with this exact structure:
{
  "response_type": "SUPPORTED" | "CONFLICTING" | "INSUFFICIENT",
  "answer": "One or two sentence direct answer",
  "explanation": "Detailed explanation referencing the evidence",
  "confidence": 0.0-1.0,
  "conflicts": [
    {
      "section_a": "...",
      "section_b": "...",
      "explanation": "...",
      "is_conflict": true,
      "precedence_found": false,
      "precedence_rule": null
    }
  ],
  "warning": "Optional warning message or null"
}

If response_type is SUPPORTED, conflicts array should be empty.
If response_type is CONFLICTING, include the conflict details.
If response_type is INSUFFICIENT, answer must say insufficient evidence."""


def _format_evidence_for_prompt(evidence: List[EvidenceItem]) -> str:
    parts = []
    for i, ev in enumerate(evidence, 1):
        section_ref = f"§{ev.section}" if ev.section else ev.section_title
        parts.append(
            f"[Evidence {i}] {section_ref} — {ev.section_title}\n"
            f"Document: {ev.document_title}\n"
            f"Similarity: {ev.similarity:.2f}\n"
            f'"{ev.text}"\n'
        )
    return "\n".join(parts)


def _format_conflicts_for_prompt(candidates) -> str:
    if not candidates:
        return "No conflict candidates detected by deterministic analysis."
    parts = []
    for a, b in candidates:
        parts.append(
            f"CANDIDATE CONFLICT:\n"
            f"  Passage A: §{a.section} ({a.section_title}) — {a.text[:200]}...\n"
            f"  Passage B: §{b.section} ({b.section_title}) — {b.text[:200]}...\n"
        )
    return "\n".join(parts)


# ──────────────────────────── PROVIDERS ─────────────────────────────────

class LLMProvider(ABC):
    @abstractmethod
    def analyze(
        self,
        question: str,
        evidence: List[EvidenceItem],
        conflict_candidates,
        evidence_sufficient: bool,
    ) -> dict:
        """Return a parsed dict matching the JSON schema in SYSTEM_PROMPT."""
        ...


class MockProvider(LLMProvider):
    """
    Demo mode — no API key needed.
    Uses deterministic rules to classify questions and generate realistic responses.
    """

    def analyze(
        self,
        question: str,
        evidence: List[EvidenceItem],
        conflict_candidates,
        evidence_sufficient: bool,
    ) -> dict:
        from app.services.contradiction import build_conflict_details

        # Classification logic
        if not evidence_sufficient or not evidence:
            return {
                "response_type": "INSUFFICIENT",
                "answer": "Insufficient evidence in the provided rulebook.",
                "explanation": (
                    "The retrieved passages do not contain information directly relevant to this question. "
                    "The university rulebook does not appear to address this specific scenario. "
                    "Please consult the Dean of Students or the relevant administrative office for guidance."
                ),
                "confidence": 0.1,
                "conflicts": [],
                "warning": "No relevant policy found in the corpus.",
            }

        # Check for conflicts
        if conflict_candidates:
            conflicts_data = []
            for a, b in conflict_candidates:
                conflicts_data.append({
                    "section_a": f"§{a.section} ({a.section_title})" if a.section else a.section_title,
                    "section_b": f"§{b.section} ({b.section_title})" if b.section else b.section_title,
                    "explanation": (
                        f"The rulebook contains two provisions that address the same topic but specify "
                        f"different rules. §{a.section or a.section_title} and §{b.section or b.section_title} "
                        f"present inconsistent requirements. The rulebook does not establish "
                        f"which provision takes precedence."
                    ),
                    "is_conflict": True,
                    "precedence_found": False,
                    "precedence_rule": None,
                })

            top_ev = evidence[0]
            return {
                "response_type": "CONFLICTING",
                "answer": (
                    f"Conflicting provisions found. The rulebook contains two relevant passages "
                    f"about '{top_ev.section_title}' that specify different rules. "
                    f"The system cannot definitively answer this question without knowing which provision governs."
                ),
                "explanation": (
                    f"Based on the retrieved evidence, the question touches on a topic where the rulebook "
                    f"contains internally inconsistent provisions. "
                    f"The most relevant passage is from §{top_ev.section} ({top_ev.document_title}), "
                    f"but another passage specifies different requirements. "
                    f"No precedence clause was found that establishes which rule applies."
                ),
                "confidence": 0.7,
                "conflicts": conflicts_data,
                "warning": "⚠ Conflicting provisions detected. Consult the Registrar for clarification.",
            }

        # Supported answer
        top_ev = evidence[0]
        supporting = [f"§{ev.section} ({ev.section_title})" for ev in evidence[:3] if ev.section]
        refs = ", ".join(supporting) if supporting else "the relevant sections"

        return {
            "response_type": "SUPPORTED",
            "answer": (
                f"Based on {refs} of the Demo University rulebook: "
                f"the policy states — '{top_ev.text[:300]}'"
            ),
            "explanation": (
                f"The answer is drawn from {refs}. "
                f"The retrieved passages consistently support this policy. "
                f"Confidence is based on semantic similarity of {top_ev.similarity:.0%}."
            ),
            "confidence": min(0.95, top_ev.similarity + 0.1),
            "conflicts": [],
            "warning": None,
        }


class OpenAIProvider(LLMProvider):
    def __init__(self):
        from openai import OpenAI
        self.client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    def analyze(self, question, evidence, conflict_candidates, evidence_sufficient) -> dict:
        evidence_text = _format_evidence_for_prompt(evidence)
        conflicts_text = _format_conflicts_for_prompt(conflict_candidates)

        user_message = (
            f"QUESTION: {question}\n\n"
            f"EVIDENCE FROM RULEBOOK:\n{evidence_text}\n\n"
            f"DETERMINISTIC CONFLICT ANALYSIS:\n{conflicts_text}\n\n"
            f"EVIDENCE SUFFICIENT: {evidence_sufficient}\n\n"
            f"Analyze the evidence and return the required JSON."
        )

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_message},
                ],
                temperature=0.1,
                response_format={"type": "json_object"},
            )
            raw = response.choices[0].message.content
            return json.loads(raw)
        except Exception as e:
            logger.error(f"OpenAI error: {e}")
            # Fall back to mock
            return dict(MockProvider().analyze(question, evidence, conflict_candidates, evidence_sufficient), fallback=True)


class GeminiProvider(LLMProvider):
    def __init__(self):
        import google.generativeai as genai
        genai.configure(api_key=os.environ["GEMINI_API_KEY"])
        model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
        self.model = genai.GenerativeModel(
            model_name=model_name,
            system_instruction=SYSTEM_PROMPT,
        )

    def analyze(self, question, evidence, conflict_candidates, evidence_sufficient) -> dict:
        evidence_text = _format_evidence_for_prompt(evidence)
        conflicts_text = _format_conflicts_for_prompt(conflict_candidates)

        prompt = (
            f"QUESTION: {question}\n\n"
            f"EVIDENCE FROM RULEBOOK:\n{evidence_text}\n\n"
            f"DETERMINISTIC CONFLICT ANALYSIS:\n{conflicts_text}\n\n"
            f"EVIDENCE SUFFICIENT: {evidence_sufficient}\n\n"
            f"Analyze the evidence and return ONLY a valid JSON object matching the required schema."
        )

        try:
            response = self.model.generate_content(prompt)
            raw = response.text
            # Extract JSON from response (Gemini sometimes adds markdown)
            json_match = re.search(r'\{.*\}', raw, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
            return json.loads(raw)
        except Exception as e:
            logger.error(f"Gemini error: {e}")
            return dict(MockProvider().analyze(question, evidence, conflict_candidates, evidence_sufficient), fallback=True)


def build_llm_provider() -> tuple[LLMProvider, str]:
    """
    Factory function.
    Returns (provider_instance, provider_name).
    Falls back to MockProvider if the configured provider is unavailable.
    """
    provider_name = os.getenv("LLM_PROVIDER", "mock").lower()

    if provider_name == "openai":
        if not os.getenv("OPENAI_API_KEY"):
            logger.warning("OPENAI_API_KEY not set. Falling back to mock provider.")
            return MockProvider(), "mock"
        try:
            return OpenAIProvider(), "openai"
        except Exception as e:
            logger.error(f"OpenAI provider failed: {e}. Using mock.")
            return MockProvider(), "mock"

    if provider_name == "gemini":
        if not os.getenv("GEMINI_API_KEY"):
            logger.warning("GEMINI_API_KEY not set. Falling back to mock provider.")
            return MockProvider(), "mock"
        try:
            return GeminiProvider(), "gemini"
        except Exception as e:
            logger.error(f"Gemini provider failed: {e}. Using mock.")
            return MockProvider(), "mock"

    return MockProvider(), "mock"
