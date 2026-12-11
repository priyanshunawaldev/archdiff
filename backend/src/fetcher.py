from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import feedparser
import httpx
import yaml
from bs4 import BeautifulSoup

USER_AGENT = "ArchDiffBot/1.0 (+https://github.com/priyanshunawaldev/archdiff)"
DEFAULT_TIMEOUT = 15.0


@dataclass
class FeedSource:
    company: str
    company_slug: str
    url: str


@dataclass
class RawPost:
    url: str
    title: str
    company: str
    company_slug: str
    published_year: int
    raw_text: str


def load_feeds(feeds_path: Path) -> list[FeedSource]:
    """Load curated engineering blog RSS/Atom feeds from YAML."""
    data = yaml.safe_load(feeds_path.read_text(encoding="utf-8"))
    feeds: list[FeedSource] = []
    for item in data.get("feeds", []):
        feeds.append(
            FeedSource(
                company=item["company"],
                company_slug=item["company_slug"],
                url=item["url"],
            )
        )
    return feeds


def load_processed_urls(path: Path) -> set[str]:
    """Load deduplication set from flat sorted JSON file."""
    if not path.exists():
        return set()
    data = json.loads(path.read_text(encoding="utf-8"))
    return set(data) if isinstance(data, list) else set()


def save_processed_urls(path: Path, urls: set[str]) -> None:
    """Persist deduplication set as a flat sorted JSON array."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(sorted(urls), indent=2) + "\n", encoding="utf-8")


def extract_clean_text(html: str) -> str:
    """Strip scripts, styles, nav, and footer, returning clean article text."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
        tag.decompose()

    article = soup.find("article") or soup.find("main") or soup.body or soup
    lines = [line.strip() for line in article.get_text(separator="\n").splitlines()]
    return "\n".join(line for line in lines if line)


def parse_published_year(entry: Any) -> int:
    """Extract 4-digit publication year from a feedparser entry, defaulting to current year."""
    parsed = getattr(entry, "published_parsed", None) or getattr(entry, "updated_parsed", None)
    if parsed and len(parsed) >= 1:
        return int(parsed[0])
    return datetime.now().year


class RobotsChecker:
    """Caches robots.txt rules per origin and checks URL fetch permission."""

    def __init__(self, client: httpx.Client, user_agent: str = USER_AGENT) -> None:
        self._client = client
        self._user_agent = user_agent
        self._parsers: dict[str, RobotFileParser | None] = {}

    def can_fetch(self, url: str) -> bool:
        parsed = urlparse(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        if origin not in self._parsers:
            robots_url = f"{origin}/robots.txt"
            rp = RobotFileParser()
            try:
                resp = self._client.get(robots_url, timeout=5.0)
                if resp.status_code == 200:
                    rp.parse(resp.text.splitlines())
                    self._parsers[origin] = rp
                else:
                    self._parsers[origin] = None
            except httpx.HTTPError:
                self._parsers[origin] = None

        cached = self._parsers[origin]
        if cached is None:
            return True
        return cached.can_fetch(self._user_agent, url)


def _cache_path(cache_dir: Path, url: str) -> Path:
    digest = hashlib.sha256(url.encode("utf-8")).hexdigest()[:16]
    return cache_dir / f"{digest}.html"


def fetch_article_html(
    url: str,
    client: httpx.Client,
    cache_dir: Path,
    robots: RobotsChecker,
) -> str | None:
    """Fetch article HTML with local cache and robots.txt compliance."""
    cached = _cache_path(cache_dir, url)
    if cached.exists():
        return cached.read_text(encoding="utf-8", errors="replace")

    if not robots.can_fetch(url):
        return None

    try:
        resp = client.get(url, follow_redirects=True, timeout=DEFAULT_TIMEOUT)
        resp.raise_for_status()
    except httpx.HTTPError:
        return None

    cache_dir.mkdir(parents=True, exist_ok=True)
    cached.write_text(resp.text, encoding="utf-8", errors="replace")
    return resp.text


def fetch_feeds(
    feeds: list[FeedSource],
    processed_urls_path: Path,
    cache_dir: Path,
    max_per_feed: int = 10,
    client: httpx.Client | None = None,
) -> list[RawPost]:
    """Fetch new posts from all configured feeds, skipping already-processed URLs."""
    processed = load_processed_urls(processed_urls_path)
    results: list[RawPost] = []

    own_client = client is None
    if own_client:
        client = httpx.Client(headers={"User-Agent": USER_AGENT}, timeout=DEFAULT_TIMEOUT)

    try:
        robots = RobotsChecker(client)
        for feed in feeds:
            try:
                resp = client.get(feed.url, follow_redirects=True, timeout=DEFAULT_TIMEOUT)
                resp.raise_for_status()
            except httpx.HTTPError:
                continue

            parsed = feedparser.parse(resp.text)
            count = 0
            for entry in parsed.entries:
                if count >= max_per_feed:
                    break
                link = getattr(entry, "link", None)
                title = getattr(entry, "title", "").strip()
                if not link or not title or link in processed:
                    continue

                html = fetch_article_html(link, client, cache_dir, robots)
                if not html:
                    continue

                text = extract_clean_text(html)
                if not text:
                    continue

                results.append(
                    RawPost(
                        url=link,
                        title=title,
                        company=feed.company,
                        company_slug=feed.company_slug,
                        published_year=parse_published_year(entry),
                        raw_text=text,
                    )
                )
                count += 1
    finally:
        if own_client:
            client.close()

    return results
