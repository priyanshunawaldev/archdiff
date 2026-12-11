from pathlib import Path

import httpx

from src.fetcher import (
    FeedSource,
    extract_clean_text,
    fetch_feeds,
    load_feeds,
    load_processed_urls,
    save_processed_urls,
)
from src.models import CaseStudy, PrerequisiteConcept, Problem, ProblemsDataset


def test_models_roundtrip() -> None:
    cs = CaseStudy(
        id="discord-1",
        company="Discord",
        companySlug="discord",
        title="How Discord Stores Trillions of Messages",
        chosenApproach="Migrated from Cassandra to ScyllaDB with Rust data services.",
        summary="Full summary here.",
        canonicalProblemSlug="database-sharding",
        previousStack=["Cassandra"],
        newStack=["ScyllaDB", "Rust"],
        scaleMetric="Trillions of messages",
        keyTradeoffs=["Operational complexity"],
        sampleQuestions=[
            "Why did Discord move from Cassandra to ScyllaDB?",
            "How does Rust request coalescing help?",
            "How many nodes did Discord save?",
        ],
        thingsToKnow=[
            PrerequisiteConcept(
                term="JVM GC Pauses",
                explanation="Garbage collection cycles in Java that spike tail latency.",
            ),
            PrerequisiteConcept(
                term="Request Coalescing",
                explanation="Merging identical concurrent reads into a single database query.",
            ),
        ],
        sourceUrl="https://discord.com/blog/how-discord-stores-trillions-of-messages",
        publishedYear=2023,
    )
    dataset = ProblemsDataset(
        generatedAt="2026-01-01T00:00:00Z",
        problems=[
            Problem(
                slug="database-sharding",
                title="Database Sharding",
                description="Scaling databases.",
                caseStudies=[cs],
            )
        ],
    )
    assert dataset.problems[0].caseStudies[0].newStack == ["ScyllaDB", "Rust"]


def test_load_feeds(tmp_path: Path) -> None:
    yaml_file = tmp_path / "feeds.yaml"
    yaml_file.write_text(
        "feeds:\n  - company: Stripe\n    company_slug: stripe\n    url: https://stripe.com/blog/engineering.rss\n",
        encoding="utf-8",
    )
    feeds = load_feeds(yaml_file)
    assert len(feeds) == 1
    assert feeds[0].company_slug == "stripe"


def test_processed_urls_roundtrip(tmp_path: Path) -> None:
    path = tmp_path / "processed_urls.json"
    save_processed_urls(path, {"https://b.com", "https://a.com"})
    loaded = load_processed_urls(path)
    assert loaded == {"https://a.com", "https://b.com"}


def test_extract_clean_text() -> None:
    html = """
    <html>
      <head><script>alert(1)</script><style>body{}</style></head>
      <body>
        <nav>Menu</nav>
        <article><h1>Sharding</h1><p>We sharded Postgres.</p></article>
        <footer>Copyright</footer>
      </body>
    </html>
    """
    text = extract_clean_text(html)
    assert "Sharding" in text
    assert "We sharded Postgres." in text
    assert "Menu" not in text
    assert "Copyright" not in text


def test_fetch_feeds_skips_processed_and_respects_robots(tmp_path: Path) -> None:
    rss_xml = """<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <title>Test Blog</title>
        <item>
          <title>Allowed Post</title>
          <link>https://example.com/allowed</link>
        </item>
        <item>
          <title>Blocked Post</title>
          <link>https://example.com/private/blocked</link>
        </item>
        <item>
          <title>Already Seen</title>
          <link>https://example.com/seen</link>
        </item>
      </channel>
    </rss>"""

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url == "https://example.com/rss.xml":
            return httpx.Response(200, text=rss_xml)
        if url == "https://example.com/robots.txt":
            return httpx.Response(200, text="User-agent: *\nDisallow: /private/\n")
        if url == "https://example.com/allowed":
            return httpx.Response(200, text="<article><p>Allowed content</p></article>")
        return httpx.Response(404)

    processed_path = tmp_path / "processed_urls.json"
    save_processed_urls(processed_path, {"https://example.com/seen"})
    cache_dir = tmp_path / "raw_cache"

    client = httpx.Client(transport=httpx.MockTransport(handler))
    posts = fetch_feeds(
        feeds=[FeedSource(company="Example", company_slug="example", url="https://example.com/rss.xml")],
        processed_urls_path=processed_path,
        cache_dir=cache_dir,
        client=client,
    )

    assert len(posts) == 1
    assert posts[0].title == "Allowed Post"
    assert "Allowed content" in posts[0].raw_text
