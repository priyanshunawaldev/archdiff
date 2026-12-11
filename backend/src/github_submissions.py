"""Process approved community-submission GitHub issues into ArchDiff."""

from __future__ import annotations

import argparse
import json
import os
import re
from datetime import UTC, datetime
from pathlib import Path

import httpx
from bs4 import BeautifulSoup

from .classifier import prefilter_post
from .exporter import export_dataset
from .extractor import process_posts
from .fetcher import RawPost, load_processed_urls, save_processed_urls

URL_PATTERN = re.compile(r"https?://[^\s<>()\"']+")


def extract_url_from_issue(issue: dict) -> str | None:
    """Extract the first HTTP(S) URL from an issue body or title."""
    for text in (issue.get("body") or "", issue.get("title") or ""):
        match = URL_PATTERN.search(text)
        if match:
            return match.group(0).rstrip(".,;)")
    return None


def fetch_raw_post_from_url(url: str, client: httpx.Client) -> RawPost:
    """Fetch a single URL and extract its title and plain-text body."""
    resp = client.get(url, follow_redirects=True, timeout=15.0)
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "html.parser")
    title = soup.title.string.strip() if soup.title and soup.title.string else url
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()
    body = " ".join(soup.get_text(" ").split())
    return RawPost(
        url=url,
        title=title,
        company=url.split("/")[2],
        company_slug=url.split("/")[2].replace(".", "-"),
        published_year=datetime.now(UTC).year,
        raw_text=body,
    )


def comment_and_close_issue(
    client: httpx.Client,
    repo: str,
    issue_number: int,
    comment_body: str,
) -> None:
    """Post a summary comment and close the GitHub issue."""
    client.post(
        f"https://api.github.com/repos/{repo}/issues/{issue_number}/comments",
        json={"body": comment_body},
    ).raise_for_status()
    client.patch(
        f"https://api.github.com/repos/{repo}/issues/{issue_number}",
        json={"state": "closed"},
    ).raise_for_status()


def _github_connection() -> tuple[str, httpx.Client] | None:
    repo = os.getenv("COMMUNITY_REPO", "").strip()
    token = (
        os.getenv("COMMUNITY_GITHUB_TOKEN", "").strip()
        or os.getenv("GITHUB_TOKEN", "").strip()
    )
    if not repo or not token:
        return None

    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    return repo, httpx.Client(headers=headers, timeout=20.0)


def process_approved_issues(pending_path: Path) -> int:
    """Ingest approved issues and record which ones to close after publication."""
    connection = _github_connection()
    if connection is None:
        print("Skipping community submissions: COMMUNITY_REPO or token not set.")
        pending_path.write_text("[]", encoding="utf-8")
        return 0

    repo, client = connection
    pending: list[tuple[int, str]] = []
    processed_count = 0
    # A no-op Auth also prevents HTTPX from using credentials embedded in article URLs.
    with client, httpx.Client(auth=httpx.Auth()) as article_client:
        # Collect every page before handling issues, since closing one can shift later pages.
        issues: list[dict] = []
        page = 1
        while True:
            resp = client.get(
                f"https://api.github.com/repos/{repo}/issues",
                params={"state": "open", "labels": "community-submission,approved", "page": page},
            )
            resp.raise_for_status()
            issues.extend(resp.json())
            if "next" not in resp.links:
                break
            page += 1

        from .cli import (
            DEFAULT_CHECKPOINT_DIR,
            DEFAULT_CURATED_PATH,
            DEFAULT_OUTPUT_PATH,
            DEFAULT_PROCESSED_URLS_PATH,
            DEFAULT_UNMAPPED_PATH,
        )

        processed_urls = load_processed_urls(DEFAULT_PROCESSED_URLS_PATH)

        for issue in issues:
            issue_number = issue["number"]
            url = extract_url_from_issue(issue)
            if not url:
                comment_and_close_issue(
                    client,
                    repo,
                    issue_number,
                    "Could not find a valid HTTP(S) URL in this issue. Closing.",
                )
                continue

            if url in processed_urls:
                pending.append(
                    (issue_number, f"URL `{url}` has already been processed in ArchDiff. Closing.")
                )
                continue

            try:
                raw_post = fetch_raw_post_from_url(url, article_client)
                decision = prefilter_post(raw_post.url, raw_post.title, raw_post.raw_text)
                if decision.should_skip:
                    comment_and_close_issue(
                        client,
                        repo,
                        issue_number,
                        f"Skipped `{url}` during pre-filter: {decision.reason}",
                    )
                    continue

                extracted_cases, newly_processed = process_posts(
                    [raw_post],
                    checkpoint_dir=DEFAULT_CHECKPOINT_DIR,
                    max_posts=1,
                )
                processed_urls.update(newly_processed or [url])
                save_processed_urls(DEFAULT_PROCESSED_URLS_PATH, processed_urls)
                processed_count += 1
                outcome = (
                    "Extracted and exported."
                    if extracted_cases
                    else "Processed (no architecture deep-dive extracted)."
                )
                pending.append((issue_number, f"Processed `{url}`: {outcome}"))
            except (httpx.HTTPError, ValueError, RuntimeError) as exc:
                print(f"Could not process issue #{issue_number} ({type(exc).__name__}); leaving open.")

    if processed_count > 0:
        export_dataset(
            curated_path=DEFAULT_CURATED_PATH,
            checkpoint_dir=DEFAULT_CHECKPOINT_DIR,
            output_path=DEFAULT_OUTPUT_PATH,
            unmapped_path=DEFAULT_UNMAPPED_PATH,
        )
    pending_path.write_text(json.dumps(pending), encoding="utf-8")
    return processed_count


def finalize_published_issues(pending_path: Path) -> None:
    """Close issues recorded by a run whose dataset has been published."""
    pending = json.loads(pending_path.read_text(encoding="utf-8"))
    if not pending:
        return
    connection = _github_connection()
    if connection is None:
        raise RuntimeError("COMMUNITY_REPO or token not set; cannot finalize submissions.")
    repo, client = connection
    with client:
        for issue_number, comment in pending:
            comment_and_close_issue(client, repo, issue_number, comment)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pending_path", type=Path)
    parser.add_argument("--finalize", action="store_true")
    args = parser.parse_args()
    if args.finalize:
        finalize_published_issues(args.pending_path)
    else:
        count = process_approved_issues(args.pending_path)
        print(f"Processed {count} approved community submission(s).")


if __name__ == "__main__":
    main()
