from __future__ import annotations

import argparse
from pathlib import Path

from src.exporter import export_dataset
from src.extractor import process_posts
from src.fetcher import (
    fetch_feeds,
    load_feeds,
    load_processed_urls,
    save_processed_urls,
)

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent

DEFAULT_FEEDS_PATH = BACKEND_DIR / "feeds.yaml"
DEFAULT_PROCESSED_URLS_PATH = BACKEND_DIR / "data" / "processed_urls.json"
DEFAULT_CURATED_PATH = BACKEND_DIR / "data" / "curated_cases.json"
DEFAULT_UNMAPPED_PATH = BACKEND_DIR / "data" / "unmapped.json"
DEFAULT_HTML_CACHE_DIR = BACKEND_DIR / ".cache" / "html"
DEFAULT_CHECKPOINT_DIR = BACKEND_DIR / ".cache" / "checkpoints"
DEFAULT_OUTPUT_PATH = REPO_ROOT / "frontend" / "public" / "data" / "problems.json"


def run_ingest(max_posts: int, max_per_feed: int, delay: float) -> None:
    feeds = load_feeds(DEFAULT_FEEDS_PATH)
    raw_posts = fetch_feeds(
        feeds,
        processed_urls_path=DEFAULT_PROCESSED_URLS_PATH,
        cache_dir=DEFAULT_HTML_CACHE_DIR,
        max_per_feed=max_per_feed,
    )
    print(f"Fetched {len(raw_posts)} candidate posts from {len(feeds)} feeds.")

    extracted, newly_processed = process_posts(
        raw_posts,
        checkpoint_dir=DEFAULT_CHECKPOINT_DIR,
        max_posts=max_posts,
        request_delay_seconds=delay,
    )

    processed = load_processed_urls(DEFAULT_PROCESSED_URLS_PATH)
    processed.update(newly_processed)
    save_processed_urls(DEFAULT_PROCESSED_URLS_PATH, processed)

    dataset = export_dataset(
        curated_path=DEFAULT_CURATED_PATH,
        checkpoint_dir=DEFAULT_CHECKPOINT_DIR,
        output_path=DEFAULT_OUTPUT_PATH,
        unmapped_path=DEFAULT_UNMAPPED_PATH,
    )
    print(
        f"Ingest complete: {len(newly_processed)} newly processed, "
        f"{len(extracted)} extracted, "
        f"{dataset.totalCaseStudies} total case studies across {dataset.totalProblems} problems."
    )


def run_export() -> None:
    dataset = export_dataset(
        curated_path=DEFAULT_CURATED_PATH,
        checkpoint_dir=DEFAULT_CHECKPOINT_DIR,
        output_path=DEFAULT_OUTPUT_PATH,
        unmapped_path=DEFAULT_UNMAPPED_PATH,
    )
    print(
        f"Export complete: {dataset.totalCaseStudies} case studies across "
        f"{dataset.totalProblems} problems written to {DEFAULT_OUTPUT_PATH}."
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="ArchDiff ingestion and export CLI")
    subparsers = parser.add_subparsers(dest="command", required=True)

    ingest_parser = subparsers.add_parser("ingest", help="Fetch feeds, extract with Gemini, and export")
    ingest_parser.add_argument("--max-posts", type=int, default=20, help="Max posts to process per run")
    ingest_parser.add_argument("--max-per-feed", type=int, default=10, help="Max candidate posts per feed")
    ingest_parser.add_argument("--delay", type=float, default=4.0, help="Pacing delay (seconds) between LLM calls")

    subparsers.add_parser("export", help="Export problems.json from curated cases and checkpoints")
    return parser


def main(argv: list[str] | None = None) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)
    if args.command == "ingest":
        run_ingest(max_posts=args.max_posts, max_per_feed=args.max_per_feed, delay=args.delay)
    elif args.command == "export":
        run_export()


if __name__ == "__main__":
    main()
