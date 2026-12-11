import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Columns3,
  LayoutGrid,
  Table as TableIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { useProblems } from '../context/ProblemsContext';
import type { CanonicalProblemSlug, CaseStudy } from '../types/problem';
import { ComparisonTable } from '../components/ComparisonTable';
import { CaseStudyCards } from '../components/CaseStudyCards';
import { CaseStudyDrawer } from '../components/CaseStudyDrawer';
import { CompareDiffDrawer } from '../components/CompareDiffDrawer';
import { getCategoryTheme } from '../utils/categoryTheme';

export function ProblemPage() {
  const { slug } = useParams<{ slug: string }>();
  const { problems, isLoading } = useProblems();
  const baseProblem = problems.find((p) => p.slug === slug);

  const problem = useMemo(() => {
    if (!baseProblem || !slug) return undefined;
    const seenIds = new Set(baseProblem.caseStudies.map((cs) => cs.id));
    const secondaryMatches: CaseStudy[] = [];
    for (const p of problems) {
      if (p.slug === slug) continue;
      for (const cs of p.caseStudies) {
        if (cs.secondaryProblems?.includes(slug as CanonicalProblemSlug) && !seenIds.has(cs.id)) {
          seenIds.add(cs.id);
          secondaryMatches.push(cs);
        }
      }
    }
    if (secondaryMatches.length === 0) return baseProblem;
    return {
      ...baseProblem,
      caseStudies: [...baseProblem.caseStudies, ...secondaryMatches],
    };
  }, [baseProblem, problems, slug]);

  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'cards';
    }
    return 'table';
  });
  const [selectedStack, setSelectedStack] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedStudy, setInspectedStudy] = useState<CaseStudy | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  useEffect(() => {
    setSelectedStack('all');
    setSelectedYear('all');
    setSelectedIds([]);
    setInspectedStudy(null);
    setIsCompareOpen(false);
  }, [slug]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode('cards');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const allStacks = useMemo(() => {
    if (!problem) return [];
    const set = new Set<string>();
    for (const cs of problem.caseStudies) {
      for (const s of [...cs.previousStack, ...cs.newStack]) {
        set.add(s);
      }
    }
    return Array.from(set).sort();
  }, [problem]);

  const allYears = useMemo(() => {
    if (!problem) return [];
    const set = new Set<number>(problem.caseStudies.map((cs) => cs.publishedYear));
    return Array.from(set).sort((a, b) => b - a);
  }, [problem]);

  const filteredStudies = useMemo(() => {
    if (!problem) return [];
    return problem.caseStudies.filter((cs) => {
      const matchesStack =
        selectedStack === 'all' ||
        cs.previousStack.includes(selectedStack) ||
        cs.newStack.includes(selectedStack);
      const matchesYear =
        selectedYear === 'all' || cs.publishedYear === Number(selectedYear);
      return matchesStack && matchesYear;
    });
  }, [problem, selectedStack, selectedYear]);

  if (isLoading && !problem) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        Loading problem comparison...
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to problems
        </Link>
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Problem not found
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            The requested problem slug &ldquo;{slug}&rdquo; does not exist.
          </p>
        </div>
      </div>
    );
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const selectedStudies = problem.caseStudies.filter((cs) =>
    selectedIds.includes(cs.id)
  );
  const theme = getCategoryTheme(problem.slug);
  const CategoryIcon = theme.Icon;

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All problems
        </Link>
        <div className="mt-3 flex items-center gap-3">
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${theme.iconBgClass} ${theme.iconTextClass}`}
          >
            <CategoryIcon className="h-4.5 w-4.5" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {problem.title}
          </h1>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
          {problem.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters:
          </span>

          <select
            aria-label="Filter by technology stack"
            value={selectedStack}
            onChange={(e) => setSelectedStack(e.target.value)}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-800 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <option value="all">All stacks</option>
            {allStacks.map((stack) => (
              <option key={stack} value={stack}>
                {stack}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by published year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-800 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <option value="all">All years</option>
            {allYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          {(selectedStack !== 'all' || selectedYear !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedStack('all');
                setSelectedYear('all');
              }}
              className="text-xs text-zinc-500 underline hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.length < 2}
            onClick={() => setIsCompareOpen(true)}
            className="hidden items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:inline-flex"
          >
            <Columns3 className="h-3.5 w-3.5" />
            Compare Selected ({selectedIds.length}/3)
          </button>

          <div className="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Cards view"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cards</span>
            </button>
          </div>
        </div>
      </div>

      {filteredStudies.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No case studies match the selected filters.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <ComparisonTable
          caseStudies={filteredStudies}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onInspect={setInspectedStudy}
        />
      ) : (
        <CaseStudyCards
          caseStudies={filteredStudies}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onInspect={setInspectedStudy}
        />
      )}

      {selectedIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 sm:hidden">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {selectedIds.length} of 3 selected
            </span>
            <button
              type="button"
              disabled={selectedIds.length < 2}
              onClick={() => setIsCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
            >
              <Columns3 className="h-3.5 w-3.5" />
              Compare Selected
            </button>
          </div>
        </div>
      )}

      <CaseStudyDrawer
        caseStudy={inspectedStudy}
        onClose={() => setInspectedStudy(null)}
      />

      <CompareDiffDrawer
        isOpen={isCompareOpen}
        problemTitle={problem.title}
        selectedStudies={selectedStudies}
        onClose={() => setIsCompareOpen(false)}
        onRemove={(id) => {
          toggleSelect(id);
          if (selectedIds.length <= 1) {
            setIsCompareOpen(false);
          }
        }}
      />
    </div>
  );
}
