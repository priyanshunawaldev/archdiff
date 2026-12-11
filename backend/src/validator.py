"""Validate generated problems.json schema, uniqueness, and source URLs."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import httpx
from pydantic import ValidationError

from .models import ProblemsDataset

DEFAULT_DATASET_PATH = (
    Path(__file__).resolve().parents[2] / "frontend" / "public" / "data" / "problems.json"
)


def check_url_status(url: str, client: httpx.Client) -> tuple[bool, str | None]:
    """Return (is_fatal_error, warning_or_error_message).

    404/410 are fatal; 403/429/timeouts are non-blocking warnings.
    """
    try:
        resp = client.head(url, follow_redirects=True)
        if resp.status_code == 405:
            resp = client.get(url, follow_redirects=True)
        if resp.status_code in (404, 410):
            return True, f"Fatal HTTP {resp.status_code} for {url}"
        if resp.status_code in (403, 429) or resp.status_code >= 500:
            return False, f"Warning HTTP {resp.status_code} for {url}"
        return False, None
    except httpx.TimeoutException:
        return False, f"Warning timeout checking {url}"
    except httpx.HTTPError as exc:
        return False, f"Warning HTTP error checking {url}: {exc}"


def validate_dataset(
    dataset_path: Path = DEFAULT_DATASET_PATH,
    check_urls: bool = True,
) -> tuple[bool, list[str], list[str]]:
    """Validate dataset schema, duplicate IDs, and optionally source URLs."""
    errors: list[str] = []
    warnings: list[str] = []

    if not dataset_path.exists():
        return False, [f"Dataset file not found: {dataset_path}"], warnings

    try:
        raw = json.loads(dataset_path.read_text(encoding="utf-8"))
        dataset = ProblemsDataset.model_validate(raw)
    except (json.JSONDecodeError, ValidationError) as exc:
        return False, [f"Schema validation failed: {exc}"], warnings

    seen_ids: set[str] = set()
    urls_to_check: list[str] = []
    for problem in dataset.problems:
        for cs in problem.caseStudies:
            if cs.id in seen_ids:
                errors.append(f"Duplicate caseStudy id: {cs.id}")
            seen_ids.add(cs.id)
            urls_to_check.append(cs.sourceUrl)

    if check_urls and urls_to_check:
        with httpx.Client(
            timeout=10.0,
            headers={"User-Agent": "ArchDiff-Validator/1.0"},
        ) as client:
            for url in urls_to_check:
                is_fatal, message = check_url_status(url, client)
                if message:
                    if is_fatal:
                        errors.append(message)
                    else:
                        warnings.append(message)

    return len(errors) == 0, errors, warnings


def main() -> int:
    ok, errors, warnings = validate_dataset()
    for warning in warnings:
        print(f"[WARN] {warning}", file=sys.stderr)
    for error in errors:
        print(f"[ERROR] {error}", file=sys.stderr)
    if ok:
        print("Validation passed.")
        return 0
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
