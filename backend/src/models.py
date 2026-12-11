from typing import Literal

from pydantic import BaseModel, Field, field_validator

CanonicalProblemSlug = Literal[
    "database-sharding",
    "distributed-rate-limiting",
    "real-time-messaging",
    "zero-downtime-migrations",
    "caching-and-invalidation",
    "distributed-locking",
    "event-driven-architecture",
    "search-indexing",
    "observability-and-tracing",
    "multi-region-replication",
    "ci-cd-and-build-systems",
    "load-balancing-and-routing",
    "queueing-and-backpressure",
    "idempotency-and-payments",
    "schema-evolution",
    "other",
]


class StackTransition(BaseModel):
    fromTech: str = Field(..., min_length=1)
    toTech: str = Field(..., min_length=1)
    year: int = Field(..., ge=1995, le=2030)
    reason: str = Field(..., min_length=1)


class PrerequisiteConcept(BaseModel):
    term: str = Field(..., min_length=1)
    explanation: str = Field(..., min_length=1, description="Max 1 plain-English sentence.")


class CaseStudy(BaseModel):
    id: str = Field(..., min_length=1)
    company: str = Field(..., min_length=1)
    companySlug: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    chosenApproach: str = Field(..., min_length=1, max_length=120)
    summary: str = Field(..., min_length=1)
    canonicalProblemSlug: CanonicalProblemSlug
    secondaryProblems: list[CanonicalProblemSlug] = Field(default_factory=list, max_length=2)
    previousStack: list[str] = Field(default_factory=list)
    newStack: list[str] = Field(default_factory=list)
    stackTransitions: list[StackTransition] = Field(default_factory=list)
    evolutionNote: str | None = None
    scaleMetric: str = Field(..., min_length=1)
    keyTradeoffs: list[str] = Field(..., min_length=1)
    sampleQuestions: list[str] = Field(..., min_length=3, max_length=4)
    thingsToKnow: list[PrerequisiteConcept] = Field(..., min_length=2, max_length=4)
    sourceUrl: str = Field(..., min_length=1)
    publishedYear: int = Field(..., ge=1995, le=2030)
    tags: list[str] = Field(default_factory=list)

    @field_validator("previousStack", "newStack")
    @classmethod
    def validate_atomic_stack_names(cls, items: list[str]) -> list[str]:
        cleaned: list[str] = []
        for raw in items:
            token = raw.strip()
            if not token:
                raise ValueError("Stack technology name cannot be empty.")
            if len(token) > 40 or len(token.split()) > 4 or token.endswith("."):
                raise ValueError(
                    f"Stack item '{token}' must be a short, atomic technology name (not a sentence)."
                )
            cleaned.append(token)
        return cleaned


class ExtractionResult(BaseModel):
    isArchitectureDeepDive: bool
    skipReason: str | None = None
    caseStudy: CaseStudy | None = None


class Problem(BaseModel):
    slug: CanonicalProblemSlug
    title: str
    description: str
    caseStudies: list[CaseStudy] = Field(default_factory=list)


class ProblemsDataset(BaseModel):
    generatedAt: str
    totalProblems: int = 0
    totalCaseStudies: int = 0
    problems: list[Problem] = Field(default_factory=list)
