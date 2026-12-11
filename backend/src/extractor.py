from __future__ import annotations

import hashlib
import json
import os
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any

from google import genai
from google.genai import types
from google.genai.errors import APIError

from src.classifier import prefilter_post
from src.fetcher import RawPost
from src.models import CaseStudy, ExtractionResult

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
MAX_INPUT_CHARS = 24_000

_SYSTEM_PROMPT = """You are a principal distributed-systems engineer extracting structured architectural case studies from engineering blog posts.

Rules:
1. Decide if the post is a genuine engineering architecture/systems deep dive (`isArchitectureDeepDive`). If it is marketing, hiring, culture, a shallow tutorial, or release notes, set `isArchitectureDeepDive=false`, explain why in `skipReason`, and set `caseStudy=null`.
2. If `isArchitectureDeepDive=true`, populate `caseStudy` with transformative structured facts (NEVER copy-paste full sentences or paragraphs from the article):
   - `id`: `<companySlug>-<short-kebab-topic>-<publishedYear>`
   - `chosenApproach`: concise 1-line summary (<= 120 chars) for a comparison table.
   - `summary`: concise 2-3 sentence architectural summary in your own words.
   - `canonicalProblemSlug`: choose the single best-fitting canonical slug; use `"other"` only if none of the 15 specific slugs fit.
   - `secondaryProblems`: 0-2 additional matching slugs.
   - `previousStack` and `newStack`: ONLY short, atomic technology names (e.g. `"PostgreSQL"`, `"Redis"`, `"ScyllaDB"`, `"Rust"`, `"Go"`). NEVER put full sentences or descriptions here.
   - `stackTransitions`: concrete technology transitions `{fromTech, toTech, year, reason}`.
   - `evolutionNote`: always `null` (computed deterministically later).
   - `scaleMetric`: concrete scale metric from the post (e.g. `"10M+ req/s"`, `"20B+ rows"`).
   - `keyTradeoffs`: 2-4 concise engineering trade-offs.
   - `sampleQuestions`: 3-4 natural-language questions an engineer would ask that this post answers.
   - `thingsToKnow`: 2-4 `PrerequisiteConcept(term, explanation)` entries needed before reading, each explanation at most 1 plain-English sentence.
   - `tags`: 3-5 lowercase kebab-case tags.
"""


def get_gemini_model() -> str:
    return os.environ.get("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL


def checkpoint_path_for_url(checkpoint_dir: Path, url: str) -> Path:
    digest = hashlib.sha256(url.encode("utf-8")).hexdigest()[:16]
    return checkpoint_dir / f"{digest}.json"


def load_checkpoint(checkpoint_dir: Path, url: str) -> dict[str, Any] | None:
    path = checkpoint_path_for_url(checkpoint_dir, url)
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def save_checkpoint(checkpoint_dir: Path, url: str, payload: dict[str, Any]) -> None:
    checkpoint_dir.mkdir(parents=True, exist_ok=True)
    path = checkpoint_path_for_url(checkpoint_dir, url)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def _is_retryable_error(exc: Exception) -> bool:
    if isinstance(exc, APIError):
        code = getattr(exc, "code", None)
        if code in {429, 500, 502, 503, 504}:
            return True
    msg = str(exc).lower()
    return any(tok in msg for tok in ("429", "resource_exhausted", "500", "502", "503", "504"))


def _build_user_prompt(post: RawPost) -> str:
    truncated_body = post.raw_text[:MAX_INPUT_CHARS]
    return (
        f"Company: {post.company} (companySlug: {post.company_slug})\n"
        f"Title: {post.title}\n"
        f"Published Year: {post.published_year}\n"
        f"Source URL: {post.url}\n\n"
        f"Article Text:\n{truncated_body}"
    )


def extract_case_study(
    post: RawPost,
    client: Any,
    *,
    model: str | None = None,
    max_retries: int = 4,
    base_backoff_seconds: float = 2.0,
    sleep_fn: Callable[[float], None] = time.sleep,
) -> ExtractionResult:
    """Call Gemini in a single structured-output pass with exponential backoff on 429/5xx."""
    selected_model = model or get_gemini_model()
    prompt = _build_user_prompt(post)
    config = types.GenerateContentConfig(
        system_instruction=_SYSTEM_PROMPT,
        response_mime_type="application/json",
        response_schema=ExtractionResult,
        temperature=0.1,
    )

    last_exc: Exception | None = None
    for attempt in range(max_retries + 1):
        try:
            response = client.models.generate_content(
                model=selected_model,
                contents=prompt,
                config=config,
            )
            if getattr(response, "parsed", None) is not None:
                parsed = response.parsed
                if isinstance(parsed, ExtractionResult):
                    return parsed
                return ExtractionResult.model_validate(parsed)

            raw_json = getattr(response, "text", None)
            if not raw_json:
                raise ValueError("Empty response from Gemini structured output")
            return ExtractionResult.model_validate_json(raw_json)
        except Exception as exc:
            last_exc = exc
            if attempt >= max_retries or not _is_retryable_error(exc):
                raise
            delay = base_backoff_seconds * (2**attempt)
            sleep_fn(delay)

    assert last_exc is not None
    raise last_exc


def process_posts(
    posts: list[RawPost],
    checkpoint_dir: Path,
    *,
    client: Any | None = None,
    max_posts: int = 20,
    request_delay_seconds: float = 4.0,
    max_retries: int = 4,
    base_backoff_seconds: float = 2.0,
    sleep_fn: Callable[[float], None] = time.sleep,
) -> tuple[list[CaseStudy], list[str]]:
    """Run heuristic filter + single-pass Gemini extraction with per-post checkpointing.

    Returns (extracted_case_studies, newly_processed_urls).
    """
    extracted: list[CaseStudy] = []
    processed_urls: list[str] = []
    llm_calls_made = 0
    posts_attempted = 0

    for post in posts:
        existing = load_checkpoint(checkpoint_dir, post.url)
        if existing is not None:
            if existing.get("status") == "extracted" and existing.get("caseStudy"):
                extracted.append(CaseStudy.model_validate(existing["caseStudy"]))
            continue

        if posts_attempted >= max_posts:
            break
        posts_attempted += 1

        decision = prefilter_post(post.url, post.title, post.raw_text)
        if decision.should_skip:
            save_checkpoint(
                checkpoint_dir,
                post.url,
                {
                    "url": post.url,
                    "status": "skipped_heuristic",
                    "skipReason": decision.reason,
                    "caseStudy": None,
                },
            )
            processed_urls.append(post.url)
            continue

        if client is None:
            client = genai.Client()

        if llm_calls_made > 0 and request_delay_seconds > 0:
            sleep_fn(request_delay_seconds)

        result = extract_case_study(
            post,
            client,
            max_retries=max_retries,
            base_backoff_seconds=base_backoff_seconds,
            sleep_fn=sleep_fn,
        )
        llm_calls_made += 1

        if result.isArchitectureDeepDive and result.caseStudy is not None:
            case_study = result.caseStudy.model_copy(
                update={
                    "company": post.company,
                    "companySlug": post.company_slug,
                    "sourceUrl": post.url,
                    "publishedYear": post.published_year,
                    "evolutionNote": None,
                }
            )
            save_checkpoint(
                checkpoint_dir,
                post.url,
                {
                    "url": post.url,
                    "status": "extracted",
                    "skipReason": None,
                    "caseStudy": case_study.model_dump(mode="json"),
                },
            )
            extracted.append(case_study)
        else:
            save_checkpoint(
                checkpoint_dir,
                post.url,
                {
                    "url": post.url,
                    "status": "skipped_llm",
                    "skipReason": result.skipReason or "Not an architecture deep dive",
                    "caseStudy": None,
                },
            )

        processed_urls.append(post.url)

    return extracted, processed_urls
