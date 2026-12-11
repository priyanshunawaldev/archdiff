# ArchDiff Workspace Rules
- Monorepo layout: `/frontend` (Vite + React + TypeScript + Tailwind CSS) and `/backend` (Python + `uv` + Pydantic + `google-genai`).
- Hard constraint: $0/month hobby stack. Zero live LLM calls on user search, zero paid APIs, no login walls.
- Aesthetic: Crisp developer tool (Linear/Vercel/Raycast style), light mode default + dark mode toggle, high-contrast neutral slate/zinc surfaces, monospace for tech stacks/years/metrics.
- Shared schema contract: `frontend/src/types/problem.ts` and `backend/src/models.py` must stay strictly in sync.
- Verification required before ending any phase:
  - Frontend changes: `npm run build` + browser subagent check (desktop + mobile viewport).
  - Backend changes: `uv run ruff check` + `uv run pytest`.
- Keep changes scoped to the active phase in `PLAN.md`. Do not refactor unrelated files.