from __future__ import annotations

import json
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path

from src.models import CanonicalProblemSlug, CaseStudy, Problem, ProblemsDataset

PROBLEM_CATALOG: list[tuple[CanonicalProblemSlug, str, str]] = [
    (
        "database-sharding",
        "Database Sharding",
        "How engineering teams partition monolithic relational or NoSQL databases horizontally to scale writes, isolate noisy neighbors, and avoid cross-shard joins.",
    ),
    (
        "distributed-rate-limiting",
        "Distributed Rate Limiting",
        "Enforcing per-user, per-IP, and per-tenant request quotas across globally distributed edge and API servers without becoming a latency bottleneck.",
    ),
    (
        "real-time-messaging",
        "Real-Time Messaging",
        "Delivering low-latency presence, typing indicators, and fan-out messages to millions of concurrent WebSocket connections.",
    ),
    (
        "zero-downtime-migrations",
        "Zero-Downtime Migrations",
        "Moving terabytes of live production data between schemas, engines, or cloud providers without locking tables or dropping traffic.",
    ),
    (
        "caching-and-invalidation",
        "Caching & Invalidation",
        "Reducing database read load and tail latency with multi-tier caches, lease mechanisms, and coherent invalidation pipelines.",
    ),
    (
        "distributed-locking",
        "Distributed Locking",
        "Coordinating mutual exclusion, leader election, and fencing tokens across unreliable networks without split-brain corruption.",
    ),
    (
        "event-driven-architecture",
        "Event-Driven Architecture",
        "Decoupling microservices with durable event logs, outbox patterns, and replayable consumers at high throughput.",
    ),
    (
        "search-indexing",
        "Search & Indexing",
        "Building low-latency full-text, faceted, and vector search pipelines that stay fresh under continuous write traffic.",
    ),
    (
        "observability-and-tracing",
        "Observability & Tracing",
        "Collecting, sampling, and querying distributed traces, metrics, and logs at massive cardinality without blowing storage budgets.",
    ),
    (
        "multi-region-replication",
        "Multi-Region Replication",
        "Serving users from geographically distributed regions while balancing replication lag, conflict resolution, and failover.",
    ),
    (
        "ci-cd-and-build-systems",
        "CI/CD & Build Systems",
        "Keeping monorepo builds, test suites, and production deployments fast and deterministic for thousands of engineers.",
    ),
    (
        "load-balancing-and-routing",
        "Load Balancing & Routing",
        "Distributing millions of requests per second across healthy backends with consistent hashing, health checks, and edge proxies.",
    ),
    (
        "queueing-and-backpressure",
        "Queueing & Backpressure",
        "Absorbing traffic spikes, isolating slow consumers, and shedding load gracefully before queues exhaust memory.",
    ),
    (
        "idempotency-and-payments",
        "Idempotency & Payments",
        "Guaranteeing exactly-once financial side effects across retries, network timeouts, and partial failures.",
    ),
    (
        "schema-evolution",
        "Schema Evolution",
        "Evolving APIs, serialization formats, and storage schemas safely across backward- and forward-compatible deployments.",
    ),
]


def _normalize_url(url: str) -> str:
    return url.strip().rstrip("/")


def load_curated_cases(path: Path) -> list[CaseStudy]:
    if not path.exists():
        return []
    raw = json.loads(path.read_text(encoding="utf-8"))
    return [CaseStudy.model_validate(item) for item in raw]


def load_extracted_checkpoints(checkpoint_dir: Path) -> list[CaseStudy]:
    if not checkpoint_dir.exists():
        return []
    cases: list[CaseStudy] = []
    for file_path in sorted(checkpoint_dir.glob("*.json")):
        payload = json.loads(file_path.read_text(encoding="utf-8"))
        if payload.get("status") == "extracted" and payload.get("caseStudy"):
            cases.append(CaseStudy.model_validate(payload["caseStudy"]))
    return cases


def apply_evolution_notes(cases: list[CaseStudy]) -> list[CaseStudy]:
    """Deterministically group by (companySlug, canonicalProblemSlug) sorted by publishedYear
    and populate evolutionNote on older posts when multiple eras exist."""
    groups: dict[tuple[str, str], list[CaseStudy]] = defaultdict(list)
    for case in cases:
        groups[(case.companySlug, case.canonicalProblemSlug)].append(case)

    updated: list[CaseStudy] = []
    for group in groups.values():
        ordered = sorted(group, key=lambda c: (c.publishedYear, c.id))
        if len(ordered) >= 2:
            newest = ordered[-1]
            for older in ordered[:-1]:
                note = (
                    f"Superseded in {newest.publishedYear} by \"{newest.title}\" "
                    f"({newest.chosenApproach})"
                )
                updated.append(older.model_copy(update={"evolutionNote": note}))
            updated.append(newest)
        else:
            updated.extend(ordered)

    return updated


def export_dataset(
    *,
    curated_path: Path,
    checkpoint_dir: Path,
    output_path: Path,
    unmapped_path: Path,
    extra_cases: list[CaseStudy] | None = None,
) -> ProblemsDataset:
    """Merge curated + extracted cases, quarantine 'other', compute evolutionNotes, and write JSON."""
    curated = load_curated_cases(curated_path)
    extracted = load_extracted_checkpoints(checkpoint_dir)
    if extra_cases:
        extracted = [*extracted, *extra_cases]

    # Curated entries win on URL collision.
    merged_by_url: dict[str, CaseStudy] = {}
    for case in extracted:
        merged_by_url[_normalize_url(case.sourceUrl)] = case
    for case in curated:
        merged_by_url[_normalize_url(case.sourceUrl)] = case

    published_cases: list[CaseStudy] = []
    unmapped_cases: list[CaseStudy] = []
    for case in merged_by_url.values():
        if case.canonicalProblemSlug == "other":
            unmapped_cases.append(case)
        else:
            published_cases.append(case)

    published_cases = apply_evolution_notes(published_cases)

    by_problem: dict[str, list[CaseStudy]] = defaultdict(list)
    for case in published_cases:
        by_problem[case.canonicalProblemSlug].append(case)

    problems: list[Problem] = []
    for slug, title, description in PROBLEM_CATALOG:
        bucket = by_problem.get(slug, [])
        if not bucket:
            continue
        bucket.sort(key=lambda c: (-c.publishedYear, c.companySlug, c.id))
        problems.append(
            Problem(
                slug=slug,
                title=title,
                description=description,
                caseStudies=bucket,
            )
        )

    dataset = ProblemsDataset(
        generatedAt=datetime.now(UTC).isoformat(),
        totalProblems=len(problems),
        totalCaseStudies=sum(len(p.caseStudies) for p in problems),
        problems=problems,
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(dataset.model_dump(mode="json"), indent=2) + "\n",
        encoding="utf-8",
    )

    unmapped_sorted = sorted(unmapped_cases, key=lambda c: (c.companySlug, c.publishedYear, c.id))
    unmapped_path.parent.mkdir(parents=True, exist_ok=True)
    unmapped_path.write_text(
        json.dumps([c.model_dump(mode="json") for c in unmapped_sorted], indent=2) + "\n",
        encoding="utf-8",
    )

    return dataset
