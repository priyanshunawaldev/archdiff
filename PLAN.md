# ArchDiff — Implementation Plan

## Goal Description
Build **ArchDiff**, a $0/month, problem-first engineering blog search and side-by-side comparison web app. Engineers search a specific production problem (e.g., `database-sharding`, `distributed-rate-limiting`) and compare how top engineering teams (Notion, Discord, Stripe, Figma, Cloudflare, Uber, Netflix, Shopify, GitHub) solved it—side by side, with scale metrics, stack transitions, trade-offs, and direct links to original posts.

- **Serving**: Static JSON (`frontend/public/data/problems.json`) on Cloudflare Pages. Zero live LLM calls on user visit.
- **Ingestion**: Offline Python (`uv`) pipeline using RSS/Atom + `robots.txt`-compliant HTML extraction + `google-genai` (Gemini Free Tier) with Pydantic structured outputs, scheduled weekly via GitHub Actions.
- **Aesthetic**: Linear/Vercel/Raycast-inspired developer tool, light mode default + dark mode toggle, monospace for tech stacks/years/metrics.

---

## 1. Shared Data Schema

`frontend/src/types/problem.ts` and `backend/src/models.py` must stay strictly in sync.

### TypeScript (`frontend/src/types/problem.ts`)
```ts
export type CanonicalProblemSlug =
  | 'database-sharding'
  | 'distributed-rate-limiting'
  | 'real-time-messaging'
  | 'zero-downtime-migrations'
  | 'caching-and-invalidation'
  | 'distributed-locking'
  | 'event-driven-architecture'
  | 'search-indexing'
  | 'observability-and-tracing'
  | 'multi-region-replication'
  | 'ci-cd-and-build-systems'
  | 'load-balancing-and-routing'
  | 'queueing-and-backpressure'
  | 'idempotency-and-payments'
  | 'schema-evolution'
  | 'other';

export interface StackTransition {
  fromTech: string;
  toTech: string;
  year: number;
  reason: string;
}

export interface PrerequisiteConcept {
  term: string;
  explanation: string;
}

export interface CaseStudy {
  id: string;
  company: string;
  companySlug: string;
  title: string;
  chosenApproach: string;
  summary: string;
  canonicalProblemSlug: CanonicalProblemSlug;
  secondaryProblems: CanonicalProblemSlug[];
  previousStack: string[];
  newStack: string[];
  stackTransitions: StackTransition[];
  evolutionNote: string | null;
  scaleMetric: string;
  keyTradeoffs: string[];
  sampleQuestions?: string[];
  thingsToKnow?: PrerequisiteConcept[];
  sourceUrl: string;
  publishedYear: number;
  tags: string[];
}

export interface Problem {
  slug: CanonicalProblemSlug;
  title: string;
  description: string;
  caseStudies: CaseStudy[];
}

export interface ProblemsDataset {
  generatedAt: string;
  totalProblems: number;
  totalCaseStudies: number;
  problems: Problem[];
}
```

### Pydantic (`backend/src/models.py`)
```python
from enum import Enum
from pydantic import BaseModel, Field, HttpUrl


class CanonicalProblemSlug(str, Enum):
    DATABASE_SHARDING = "database-sharding"
    DISTRIBUTED_RATE_LIMITING = "distributed-rate-limiting"
    REAL_TIME_MESSAGING = "real-time-messaging"
    ZERO_DOWNTIME_MIGRATIONS = "zero-downtime-migrations"
    CACHING_AND_INVALIDATION = "caching-and-invalidation"
    DISTRIBUTED_LOCKING = "distributed-locking"
    EVENT_DRIVEN_ARCHITECTURE = "event-driven-architecture"
    SEARCH_INDEXING = "search-indexing"
    OBSERVABILITY_AND_TRACING = "observability-and-tracing"
    MULTI_REGION_REPLICATION = "multi-region-replication"
    CI_CD_AND_BUILD_SYSTEMS = "ci-cd-and-build-systems"
    LOAD_BALANCING_AND_ROUTING = "load-balancing-and-routing"
    QUEUEING_AND_BACKPRESSURE = "queueing-and-backpressure"
    IDEMPOTENCY_AND_PAYMENTS = "idempotency-and-payments"
    SCHEMA_EVOLUTION = "schema-evolution"
    OTHER = "other"


class StackTransition(BaseModel):
    fromTech: str = Field(..., min_length=1)
    toTech: str = Field(..., min_length=1)
    year: int = Field(..., ge=1995, le=2030)
    reason: str = Field(..., min_length=1)


class PrerequisiteConcept(BaseModel):
    term: str = Field(..., min_length=1)
    explanation: str = Field(..., min_length=1)


class CaseStudy(BaseModel):
    id: str
    company: str
    companySlug: str
    title: str
    chosenApproach: str = Field(..., min_length=1, max_length=120)
    summary: str
    canonicalProblemSlug: CanonicalProblemSlug
    secondaryProblems: list[CanonicalProblemSlug] = Field(default_factory=list, max_length=2)
    previousStack: list[str] = Field(default_factory=list)
    newStack: list[str] = Field(default_factory=list)
    stackTransitions: list[StackTransition] = Field(default_factory=list)
    evolutionNote: str | None = None
    scaleMetric: str
    keyTradeoffs: list[str] = Field(min_length=1)
    sampleQuestions: list[str] = Field(..., min_length=3, max_length=4)
    thingsToKnow: list[PrerequisiteConcept] = Field(..., min_length=2, max_length=4)
    sourceUrl: str
    publishedYear: int = Field(..., ge=1995, le=2030)
    tags: list[str] = Field(default_factory=list)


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
    totalProblems: int
    totalCaseStudies: int
    problems: list[Problem]
```

---

## 2. Phased Build Plan

### Phase 1 — Frontend Scaffold & Seed Data
**Goal**: Initialize `/frontend` with Vite + React + TypeScript + Tailwind CSS, routing, light/dark theme toggle, shared schema, and 4 realistic seed problems (3–4 real companies each).

**Files to Create / Edit**:
- `frontend/package.json` (Vite, React 18+, TypeScript, Tailwind CSS, `react-router-dom`, `lucide-react`, `minisearch`)
- `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html`
- `frontend/public/_redirects` (`/* /index.html 200` for Cloudflare Pages SPA routing)
- `frontend/src/index.css` (Tailwind base + neutral slate/zinc tokens + monospace font utilities)
- `frontend/src/types/problem.ts` (Exact TypeScript schema above)
- `frontend/src/data/seedProblems.ts` (4 seed problems: `database-sharding`, `distributed-rate-limiting`, `real-time-messaging`, `zero-downtime-migrations` with 3–4 real companies each, e.g., Notion, Discord, Figma, Stripe, Cloudflare, Shopify, GitHub)
- `frontend/src/components/Layout.tsx` (Header with logo, theme toggle, "Submit a Post" trigger, footer with Buttondown/GitHub Discussions email signup link)
- `frontend/src/App.tsx` (Routes for `/` and `/problems/:slug`)

**Verification**:
- `cd frontend && npm run build` (must succeed with 0 TypeScript/Vite errors).

---

### Phase 2 — Core Comparison UI & Interactive Diff
**Goal**: Build the Home search + fuzzy filtering (`MiniSearch`), Problem Comparison page (`/problems/:slug`) with Table/Cards view (auto-switching to Cards on `<768px`), stack & year filters, row detail drawer (showing `stackTransitions` timeline + `evolutionNote`), 2–3 company "Compare Selected" diff drawer, "Copy as Markdown" for RFCs, and "Submit a Post" modal (pre-filled GitHub Issue template link).

**Files to Create / Edit**:
- `frontend/src/pages/HomePage.tsx` (Search bar with `MiniSearch` fuzzy matching across problem titles, tags, summaries, and stack keywords; popular problem cards)
- `frontend/src/pages/ProblemPage.tsx` (Problem header, Table/Cards toggle, stack & year filters, sticky "Compare Selected" bar on mobile)
- `frontend/src/components/ComparisonTable.tsx` (Desktop table with company, `previousStack` -> `newStack`, `scaleMetric`, `publishedYear`, `keyTradeoffs`, selection checkboxes)
- `frontend/src/components/CaseStudyCards.tsx` (Mobile-first & toggleable card layout)
- `frontend/src/components/CaseStudyDrawer.tsx` (Slide-over detail drawer with `stackTransitions` timeline stepper, `evolutionNote`, full trade-offs, and external link)
- `frontend/src/components/CompareDiffDrawer.tsx` (Side-by-side 2–3 company diff view + "Copy as Markdown" button)
- `frontend/src/components/SubmitPostModal.tsx` (Modal generating a pre-filled GitHub Issue URL)

**Verification**:
- `cd frontend && npm run build`
- Browser subagent check on desktop (`1280x800`) and mobile (`390x844`) viewports: verify search, Table/Cards auto-switch, filters, detail drawer, 2-company diff drawer, and theme toggle.

---

### Phase 3 — Backend Ingestion Scaffold
**Goal**: Initialize `/backend` with `uv`, curated `feeds.yaml` (10–15 elite engineering blogs), `robots.txt`-compliant RSS/Atom + HTML fetcher (`trafilatura`), flat sorted JSON deduplication state (`backend/data/processed_urls.json`), and a local/gitignored raw HTML cache.

**Files to Create / Edit**:
- `backend/pyproject.toml` (`uv` project with `pydantic`, `httpx`, `feedparser`, `trafilatura`, `pyyaml`, `google-genai`, `pytest`, `ruff`)
- `backend/src/models.py` (Exact Pydantic models above)
- `backend/feeds.yaml` (10–15 curated engineering blogs: Notion, Discord, Stripe, Figma, Cloudflare, Uber, Netflix, Shopify, GitHub, Dropbox, Slack, Airbnb)
- `backend/src/fetcher.py` (`robots.txt` checker via `urllib.robotparser`, RSS/Atom parser, `trafilatura` HTML fallback, content-hash deduplication)
- `backend/src/cache.py` (Manages committed `backend/data/processed_urls.json` for CI deduplication and local/gitignored raw HTML cache)
- `backend/data/processed_urls.json` (Flat sorted JSON list of processed URLs + content hashes)
- `backend/tests/test_fetcher.py` (Unit tests for `robots.txt` respect, deduplication, and feed parsing)

**Verification**:
- `cd backend && uv run ruff check`
- `cd backend && uv run pytest`

---

### Phase 4 — AI Extraction & Canonical Clustering
**Goal**: Implement the free local heuristic pre-filter (`classifier.py`) and single-pass `google-genai` Pydantic structured extractor (`extractor.py`) returning `ExtractionResult(isArchitectureDeepDive, skipReason, caseStudy)` with `sampleQuestions` and `thingsToKnow`, exponential backoff on 429/5xx, configurable pacing delay, per-post disk checkpointing, `--max-posts` cap, and canonical problem-slug mapping. In `exporter.py`, quarantine `other` posts to `backend/data/unmapped.json`, merge `backend/data/curated_cases.json` (curated wins on URL collision), and deterministically generate cross-post `evolutionNote`s by grouping `(companySlug, canonicalProblemSlug)` sorted by `publishedYear`.

**Files to Create / Edit**:
- `frontend/src/types/problem.ts` & `backend/src/models.py` (Synced `PrerequisiteConcept`, `sampleQuestions`, `thingsToKnow`, `ExtractionResult`, and atomic stack validators)
- `backend/src/classifier.py` (Free local heuristic pre-filter: hiring/careers/culture/release-note/event patterns + `< 400` words check)
- `backend/src/extractor.py` (Single-pass `google-genai` structured output using `GEMINI_MODEL`, exponential backoff on 429/5xx, pacing delay, per-post checkpointing, `--max-posts` cap)
- `backend/src/exporter.py` (Quarantines `other` to `backend/data/unmapped.json`, merges `backend/data/curated_cases.json` with curated winning on URL collision, generates deterministic `evolutionNote`s, and writes `frontend/public/data/problems.json`)
- `backend/data/curated_cases.json` (Hand-curated seed case studies preserved across weekly runs)
- `backend/src/cli.py` (CLI entrypoint: `uv run python -m src.cli ingest --max-posts 20` and `uv run python -m src.cli export`)
- `backend/tests/test_extractor.py` (Mocked Gemini response tests for heuristic skipping, single-pass structured extraction, `unmapped.json` quarantine, curated merge precedence, `evolutionNote` generation, and checkpoint resume)

**Verification**:
- `cd backend && uv run ruff check && uv run pytest`
- `cd backend && uv run python -m src.cli export`

---

### Phase 5 — Wiring, Validation & Automation
**Goal**: Connect `/frontend` (`src/services/problemsApi.ts`) to `public/data/problems.json` with loading/error states and seed fallback, add a schema/broken-link validator script, and add a weekly GitHub Actions workflow.

**Files to Create / Edit**:
- `frontend/src/services/problemsApi.ts` (Fetches `/data/problems.json` with graceful fallback to `seedProblems` in dev/offline)
- `frontend/src/pages/HomePage.tsx` & `frontend/src/pages/ProblemPage.tsx` (Wire loading/error states to `problemsApi`)
- `backend/src/validator.py` (Validates `frontend/public/data/problems.json` against `ProblemsDataset` Pydantic schema, checks duplicate IDs, and fails CI on 404/410 `sourceUrl`s while logging 403/429/timeouts as warnings)
- `.github/workflows/weekly-ingest.yml` (Weekly cron job running `uv run python -m src.cli ingest --max-posts 25`, validating output, and committing updated `problems.json` + state)

**Verification**:
- `cd backend && uv run ruff check && uv run pytest`
- `cd frontend && npm run build`
- Browser subagent check verifying live `problems.json` loading and error-free console.
