import { seedProblems } from '../data/seedProblems';
import type { Problem, ProblemsDataset } from '../types/problem';

export interface ProblemsLoadResult {
  problems: Problem[];
  generatedAt: string | null;
  fromFallback: boolean;
  error: string | null;
}

/**
 * Fetch the generated `/data/problems.json` dataset, falling back gracefully
 * to `seedProblems` in dev/offline mode or if the fetch fails.
 */
export async function fetchProblemsDataset(signal?: AbortSignal): Promise<ProblemsLoadResult> {
  try {
    const response = await fetch('/data/problems.json', { signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while loading /data/problems.json`);
    }
    const payload = (await response.json()) as Partial<ProblemsDataset>;
    if (!Array.isArray(payload.problems) || payload.problems.length === 0) {
      throw new Error('Invalid or empty problems dataset');
    }
    const isValid = payload.problems.every(
      (p) =>
        p &&
        typeof p.slug === 'string' &&
        typeof p.title === 'string' &&
        typeof p.description === 'string' &&
        Array.isArray(p.caseStudies) &&
        p.caseStudies.every(
          (cs) =>
            cs &&
            typeof cs.id === 'string' &&
            typeof cs.company === 'string' &&
            typeof cs.chosenApproach === 'string' &&
            typeof cs.summary === 'string' &&
            typeof cs.sourceUrl === 'string' &&
            typeof cs.publishedYear === 'number' &&
            Array.isArray(cs.previousStack) &&
            Array.isArray(cs.newStack) &&
            Array.isArray(cs.keyTradeoffs),
        ),
    );
    if (!isValid) {
      throw new Error('Malformed problem or case study record in dataset');
    }
    return {
      problems: payload.problems,
      generatedAt: payload.generatedAt ?? null,
      fromFallback: false,
      error: null,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Failed to load problems dataset';
    return {
      problems: seedProblems,
      generatedAt: null,
      fromFallback: true,
      error: message,
    };
  }
}
