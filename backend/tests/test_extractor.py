from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from src.classifier import prefilter_post
from src.exporter import export_dataset
from src.extractor import extract_case_study, process_posts
from src.fetcher import RawPost
from src.models import CaseStudy, ExtractionResult, PrerequisiteConcept


def _long_body(words: int = 450) -> str:
    return " ".join(["architecture"] * words)


def _make_case_study(
    *,
    case_id: str = "acme-sharding-2022",
    company: str = "Acme",
    company_slug: str = "acme",
    title: str = "Sharding Postgres at Acme",
    slug: str = "database-sharding",
    source_url: str = "https://acme.dev/blog/sharding-postgres",
    published_year: int = 2022,
    chosen_approach: str = "Application-level sharding across 64 Postgres instances.",
) -> CaseStudy:
    return CaseStudy(
        id=case_id,
        company=company,
        companySlug=company_slug,
        title=title,
        chosenApproach=chosen_approach,
        summary="Acme partitioned its monolithic PostgreSQL database by tenant_id.",
        canonicalProblemSlug=slug,  # type: ignore[arg-type]
        secondaryProblems=["zero-downtime-migrations"],
        previousStack=["PostgreSQL"],
        newStack=["PostgreSQL", "Go"],
        stackTransitions=[],
        evolutionNote=None,
        scaleMetric="10B+ rows",
        keyTradeoffs=["No cross-shard SQL joins"],
        sampleQuestions=[
            "How did Acme shard PostgreSQL?",
            "Why did Acme choose tenant_id as the shard key?",
            "What trade-offs did Acme accept for cross-shard queries?",
        ],
        thingsToKnow=[
            PrerequisiteConcept(
                term="Shard Key",
                explanation="The column used to deterministically route rows to a specific database partition.",
            ),
            PrerequisiteConcept(
                term="Connection Pooling",
                explanation="Reusing open database connections across workers to avoid handshake overhead.",
            ),
        ],
        sourceUrl=source_url,
        publishedYear=published_year,
        tags=["postgres", "sharding"],
    )


class _FakeModels:
    def __init__(self, outcomes: list[ExtractionResult | Exception]) -> None:
        self._outcomes = list(outcomes)
        self.calls: list[dict] = []

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        outcome = self._outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return SimpleNamespace(parsed=outcome, text=outcome.model_dump_json())


class _FakeGenAIClient:
    def __init__(self, outcomes: list[ExtractionResult | Exception]) -> None:
        self.models = _FakeModels(outcomes)


def test_heuristic_prefilter_skips_fluff_and_short_posts() -> None:
    d1 = prefilter_post("https://acme.dev/careers/backend-engineer", "Join us", _long_body())
    assert d1.should_skip is True

    d2 = prefilter_post(
        "https://acme.dev/blog/update",
        "We're hiring distributed systems engineers!",
        _long_body(),
    )
    assert d2.should_skip is True

    d3 = prefilter_post(
        "https://acme.dev/blog/release-notes-v2",
        "Release Notes v2.4",
        _long_body(),
    )
    assert d3.should_skip is True

    d4 = prefilter_post(
        "https://acme.dev/blog/sharding",
        "Sharding Postgres",
        "short post body",
    )
    assert d4.should_skip is True
    assert "400" in (d4.reason or "")

    d5 = prefilter_post(
        "https://acme.dev/blog/sharding",
        "How we sharded Postgres across 64 nodes",
        _long_body(450),
    )
    assert d5.should_skip is False


def test_atomic_stack_validator_rejects_sentences() -> None:
    with pytest.raises(ValidationError):
        CaseStudy(
            id="bad-stack",
            company="Acme",
            companySlug="acme",
            title="Test",
            chosenApproach="Short approach",
            summary="Summary",
            canonicalProblemSlug="database-sharding",
            previousStack=["We used a single monolithic PostgreSQL database with many replicas."],
            newStack=["PostgreSQL"],
            scaleMetric="1M req/s",
            keyTradeoffs=["Tradeoff 1"],
            sampleQuestions=["Q1?", "Q2?", "Q3?"],
            thingsToKnow=[
                PrerequisiteConcept(term="T1", explanation="E1."),
                PrerequisiteConcept(term="T2", explanation="E2."),
            ],
            sourceUrl="https://acme.dev/blog/test",
            publishedYear=2023,
        )


def test_single_pass_extraction_and_backoff_on_429() -> None:
    case = _make_case_study()
    client = _FakeGenAIClient(
        [
            RuntimeError("429 RESOURCE_EXHAUSTED"),
            ExtractionResult(isArchitectureDeepDive=True, skipReason=None, caseStudy=case),
        ]
    )
    post = RawPost(
        url="https://acme.dev/blog/sharding-postgres",
        title="Sharding Postgres at Acme",
        company="Acme",
        company_slug="acme",
        published_year=2022,
        raw_text=_long_body(450),
    )

    sleeps: list[float] = []
    result = extract_case_study(
        post,
        client,
        max_retries=2,
        base_backoff_seconds=1.5,
        sleep_fn=sleeps.append,
    )

    assert result.isArchitectureDeepDive is True
    assert result.caseStudy is not None
    assert len(result.caseStudy.sampleQuestions) == 3
    assert len(result.caseStudy.thingsToKnow) == 2
    assert len(client.models.calls) == 2
    assert sleeps == [1.5]


def test_checkpoint_resume_and_max_posts_cap(tmp_path: Path) -> None:
    checkpoint_dir = tmp_path / "checkpoints"
    case1 = _make_case_study(
        case_id="acme-sharding-2022",
        source_url="https://acme.dev/blog/post-1",
    )
    case2 = _make_case_study(
        case_id="acme-sharding-2024",
        source_url="https://acme.dev/blog/post-2",
        published_year=2024,
    )

    posts = [
        RawPost(
            url="https://acme.dev/careers/join",
            title="Careers at Acme",
            company="Acme",
            company_slug="acme",
            published_year=2024,
            raw_text=_long_body(),
        ),
        RawPost(
            url="https://acme.dev/blog/post-1",
            title="Post 1",
            company="Acme",
            company_slug="acme",
            published_year=2022,
            raw_text=_long_body(),
        ),
        RawPost(
            url="https://acme.dev/blog/post-2",
            title="Post 2",
            company="Acme",
            company_slug="acme",
            published_year=2024,
            raw_text=_long_body(),
        ),
    ]

    # First run capped at max_posts=2: skips careers (heuristic), extracts post-1, stops before post-2.
    client1 = _FakeGenAIClient(
        [ExtractionResult(isArchitectureDeepDive=True, skipReason=None, caseStudy=case1)]
    )
    extracted1, newly_processed1 = process_posts(
        posts,
        checkpoint_dir,
        client=client1,
        max_posts=2,
        request_delay_seconds=0.0,
        sleep_fn=lambda _: None,
    )
    assert len(extracted1) == 1
    assert newly_processed1 == [
        "https://acme.dev/careers/join",
        "https://acme.dev/blog/post-1",
    ]
    assert len(client1.models.calls) == 1

    # Second run resumes from checkpoints: does NOT call LLM for post-1, extracts post-2.
    client2 = _FakeGenAIClient(
        [ExtractionResult(isArchitectureDeepDive=True, skipReason=None, caseStudy=case2)]
    )
    extracted2, newly_processed2 = process_posts(
        posts,
        checkpoint_dir,
        client=client2,
        max_posts=5,
        request_delay_seconds=0.0,
        sleep_fn=lambda _: None,
    )
    assert [c.id for c in extracted2] == ["acme-sharding-2022", "acme-sharding-2024"]
    assert newly_processed2 == ["https://acme.dev/blog/post-2"]
    assert len(client2.models.calls) == 1


def test_exporter_quarantine_curated_precedence_and_evolution_notes(tmp_path: Path) -> None:
    curated_path = tmp_path / "curated_cases.json"
    checkpoint_dir = tmp_path / "checkpoints"
    output_path = tmp_path / "problems.json"
    unmapped_path = tmp_path / "unmapped.json"

    curated_case = _make_case_study(
        case_id="curated-notion-2021",
        company="Notion",
        company_slug="notion",
        title="Curated Notion Sharding",
        source_url="https://notion.so/blog/sharding",
        published_year=2021,
        chosen_approach="Curated approach wins on collision.",
    )
    curated_path.write_text(
        json.dumps([curated_case.model_dump(mode="json")]),
        encoding="utf-8",
    )

    # Checkpoint 1: collides on URL with curated_case -> curated must win.
    colliding_extracted = _make_case_study(
        case_id="extracted-notion-2021",
        company="Notion",
        company_slug="notion",
        title="Extracted Notion Sharding",
        source_url="https://notion.so/blog/sharding/",
        published_year=2021,
        chosen_approach="Extracted approach should lose.",
    )
    # Checkpoint 2: newer Notion sharding post -> triggers evolutionNote on 2021 post.
    newer_notion = _make_case_study(
        case_id="notion-sharding-2024",
        company="Notion",
        company_slug="notion",
        title="Notion Sharding v2",
        source_url="https://notion.so/blog/sharding-v2",
        published_year=2024,
        chosen_approach="960 logical shards with Vitess.",
    )
    # Checkpoint 3: "other" slug -> must be quarantined to unmapped.json.
    unmapped_case = _make_case_study(
        case_id="acme-other-2023",
        company="Acme",
        company_slug="acme",
        title="Office Desk Ergonomics",
        slug="other",
        source_url="https://acme.dev/blog/desks",
        published_year=2023,
    )

    checkpoint_dir.mkdir(parents=True, exist_ok=True)
    for idx, cs in enumerate([colliding_extracted, newer_notion, unmapped_case]):
        (checkpoint_dir / f"cp_{idx}.json").write_text(
            json.dumps(
                {
                    "url": cs.sourceUrl,
                    "status": "extracted",
                    "skipReason": None,
                    "caseStudy": cs.model_dump(mode="json"),
                }
            ),
            encoding="utf-8",
        )

    dataset = export_dataset(
        curated_path=curated_path,
        checkpoint_dir=checkpoint_dir,
        output_path=output_path,
        unmapped_path=unmapped_path,
    )

    assert dataset.totalProblems == 1
    assert dataset.totalCaseStudies == 2
    sharding_cases = dataset.problems[0].caseStudies
    assert all(c.canonicalProblemSlug != "other" for c in sharding_cases)

    by_id = {c.id: c for c in sharding_cases}
    assert "curated-notion-2021" in by_id
    assert "extracted-notion-2021" not in by_id
    assert by_id["curated-notion-2021"].chosenApproach == "Curated approach wins on collision."
    assert by_id["curated-notion-2021"].evolutionNote is not None
    assert "2024" in by_id["curated-notion-2021"].evolutionNote
    assert by_id["notion-sharding-2024"].evolutionNote is None

    unmapped_data = json.loads(unmapped_path.read_text(encoding="utf-8"))
    assert len(unmapped_data) == 1
    assert unmapped_data[0]["id"] == "acme-other-2023"
