from __future__ import annotations

import re
from dataclasses import dataclass

MIN_WORD_COUNT = 400

_URL_SKIP_PATTERNS = re.compile(
    r"/(?:careers?|jobs?|hiring|recruiting|events?|webinars?|podcasts?|release-notes?|changelog|culture|internships?)(?:/|$|\?)",
    re.IGNORECASE,
)

_TITLE_SKIP_PATTERNS = re.compile(
    r"\b("
    r"hiring|we(?:'|’)?re\s+hiring|careers?|jobs?|open\s+roles|join\s+our\s+team|internships?|recruiting|"
    r"culture|diversity|inclusion|life\s+at|meet\s+the\s+team|anniversary|hackathon|retreat|"
    r"release\s+notes?|changelog|what(?:'|’)?s\s+new|product\s+update|pricing\s+update|"
    r"webinar|summit|conference|meetup|podcast|episode\s+\d+|register\s+now|keynote|cfp"
    r")\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class ClassificationDecision:
    should_skip: bool
    reason: str | None = None


def prefilter_post(url: str, title: str, raw_text: str) -> ClassificationDecision:
    """Free local heuristic pre-filter to skip non-architecture fluff before calling an LLM."""
    if _URL_SKIP_PATTERNS.search(url):
        return ClassificationDecision(
            should_skip=True,
            reason="URL matches non-architecture pattern (careers/events/release-notes/culture)",
        )

    if _TITLE_SKIP_PATTERNS.search(title):
        return ClassificationDecision(
            should_skip=True,
            reason="Title matches non-architecture pattern (hiring/culture/release-notes/events)",
        )

    word_count = len(raw_text.split())
    if word_count < MIN_WORD_COUNT:
        return ClassificationDecision(
            should_skip=True,
            reason=f"Body too short ({word_count} words < {MIN_WORD_COUNT})",
        )

    return ClassificationDecision(should_skip=False, reason=None)
