import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { seedProblems } from '../data/seedProblems';
import { fetchProblemsDataset } from '../services/problemsApi';
import type { Problem } from '../types/problem';

interface ProblemsContextValue {
  problems: Problem[];
  isLoading: boolean;
  error: string | null;
  fromFallback: boolean;
  generatedAt: string | null;
}

const ProblemsContext = createContext<ProblemsContextValue>({
  problems: seedProblems,
  isLoading: true,
  error: null,
  fromFallback: true,
  generatedAt: null,
});

export function ProblemsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProblemsContextValue>({
    problems: seedProblems,
    isLoading: true,
    error: null,
    fromFallback: true,
    generatedAt: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchProblemsDataset(controller.signal)
      .then((result) => {
        setState({
          problems: result.problems,
          isLoading: false,
          error: result.error,
          fromFallback: result.fromFallback,
          generatedAt: result.generatedAt,
        });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: err instanceof Error ? err.message : 'Failed to load dataset',
        }));
      });
    return () => controller.abort();
  }, []);

  return <ProblemsContext.Provider value={state}>{children}</ProblemsContext.Provider>;
}

export function useProblems() {
  return useContext(ProblemsContext);
}
