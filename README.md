# ArchDiff

**Production Engineering Trade-offs, Side by Side.**

ArchDiff compares real-world architecture decisions, migrations, and trade-offs from top engineering blogs — structured side by side.

## Architecture

- **Zero-cost static runtime (`/frontend`)**: Vite + React + TypeScript + Tailwind CSS serving pre-exported static JSON (`frontend/public/data/problems.json`). Zero live LLM calls on user search, zero paid APIs, no login walls.
- **Offline ingestion & extraction (`/backend`)**: Python (`uv` + Pydantic + `google-genai`) pipeline that fetches RSS/Atom feeds, filters engineering posts, extracts structured case studies with Gemini, validates schemas, and exports static JSON.

## Local Development

### Frontend
```bash
cd frontend
npm install
npm run dev
npm run build
```

### Backend
```bash
cd backend
uv sync
uv run ruff check
uv run pytest
```

### Backend CLI Commands
```bash
cd backend
# Ingest RSS/Atom feeds and extract structured cases
uv run python -m src.cli ingest

# Export validated cases to frontend/public/data/problems.json
uv run python -m src.cli export

# Validate curated and extracted case schemas
uv run python -m src.cli validator
```
