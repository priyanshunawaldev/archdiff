"""Process approved community-submission GitHub issues into ArchDiff."""

from __future__ import annotations

import os
import re
from datetime import UTC, datetime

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
        company_name=url.split("/")[2],
        company_slug=url.split("/")[2].replace(".", "-"),
        published_year=datetime.now(UTC).year,
        body_text=body,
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


def process_approved_issues() -> int:
    """Fetch open issues labeled community-submission + approved and ingest them."""
    repo = os.getenv("COMMUNITY_REPO", "").strip()
    token = (
        os.getenv("COMMUNITY_GITHUB_TOKEN", "").strip()
        or os.getenv("GITHUB_TOKEN", "").strip()
    )
    if not repo or not token:
        print("Skipping community submissions: COMMUNITY_REPO or token not set.")
        return 0

    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    processed_count = 0
    with httpx.Client(headers=headers, timeout=20.0) as client:
        resp = client.get(
            f"https://api.github.com/repos/{repo}/issues",
            params={"state": "open", "labels": "community-submission,approved"},
        )
        resp.raise_for_status()
        issues = resp.json()

        processed_urls = load_processed_urls()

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
                comment_and_close_issue(
                    client,
                    repo,
                    issue_number,
                    f"URL `{url}` has already been processed in ArchDiff. Closing.",
                )
                continue

            try:
                raw_post = fetch_raw_post_from_url(url, client)
                should_process, skip_reason = prefilter_post(raw_post)
                if not should_process:
                    comment_and_close_issue(
                        client,
                        repo,
                        issue_number,
                        f"Skipped `{url}` during pre-filter: {skip_reason}",
                    )
                    continue

                results = process_posts([raw_post], max_posts=1)
                processed_urls.add(url)
                save_processed_urls(processed_urls)
                processed_count += 1
                outcome = (
                    "Extracted and queued for export."
                    if results
                    else "Processed (no architecture deep-dive extracted)."
                )
                comment_and_close_issue(
                    client,
                    repo,
                    issue_number,
                    f"Processed `{url}`: {outcome}",
                )
            except (httpx.HTTPError, ValueError, RuntimeError) as exc:
                comment_and_close_issue(
                    client,
                    repo,
                    issue_number,
                    f"Failed to process `{url}`: `{exc}`",
                )

    if processed_count > 0:
        export_dataset()
    return processed_count


if __name__ == "__main__":
    count = process_approved_issues()
    print(f"Processed {count} approved community submission(s).")
