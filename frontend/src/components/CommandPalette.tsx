import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  ArrowRight,
  FileText,
  X,
  Building2,
} from 'lucide-react';
import { useProblems } from '../context/ProblemsContext';
import { useCommandPalette } from '../context/CommandPaletteContext';
import { useDialogFocus } from '../hooks/useDialogFocus';
import {
  buildSearchIndices,
  detectCompanyInQuery,
  getProblemStudyCount,
  type ArticleItem,
} from '../utils/problemSearch';
import { getCategoryTheme } from '../utils/categoryTheme';
import { CompanyBadge } from './CompanyBadge';
import { CaseStudyDrawer } from './CaseStudyDrawer';
import type { Problem } from '../types/problem';

const SUGGESTED_QUESTIONS = [
  'How did Notion shard Postgres?',
  'How do companies handle rate limiting?',
  'Discord ScyllaDB migration',
];

const FEATURED_COMPANIES = ['Notion', 'Discord', 'Figma', 'Stripe', 'Cloudflare'];

type PaletteEntry =
  | { kind: 'question'; id: string; text: string }
  | { kind: 'problem'; id: string; problem: Problem }
  | { kind: 'company'; id: string; company: string }
  | { kind: 'article'; id: string; item: ArticleItem };

function getEntryLabel(entry: PaletteEntry): string {
  switch (entry.kind) {
    case 'question': return entry.text;
    case 'problem': return entry.problem.title;
    case 'company': return entry.company;
    case 'article': return `${entry.item.caseStudy.company}: ${entry.item.caseStudy.title}`;
  }
}

export function CommandPalette() {
  const { isOpen, closePalette, initialQuery } = useCommandPalette();
  const [drawerItem, setDrawerItem] = useState<ArticleItem | null>(null);

  return (
    <>
      {isOpen && (
        <OpenCommandPalette
          initialQuery={initialQuery}
          onClose={closePalette}
          onOpenArticle={(item) => {
            closePalette();
            setDrawerItem(item);
          }}
        />
      )}
      <CaseStudyDrawer
        caseStudy={drawerItem?.caseStudy ?? null}
        problemTitle={drawerItem?.problem.title ?? ''}
        problemSlug={drawerItem?.problem.slug}
        onClose={() => setDrawerItem(null)}
      />
    </>
  );
}

interface OpenCommandPaletteProps {
  initialQuery: string;
  onClose: () => void;
  onOpenArticle: (item: ArticleItem) => void;
}

function OpenCommandPalette({
  initialQuery,
  onClose,
  onOpenArticle,
}: OpenCommandPaletteProps) {
  const { problems } = useProblems();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeStatusId = useId();

  const [query, setQuery] = useState(initialQuery);
  const [dismissedCompany, setDismissedCompany] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useDialogFocus(true, containerRef, onClose);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const allArticles = useMemo<ArticleItem[]>(() => {
    const items: ArticleItem[] = [];
    for (const problem of problems) {
      for (const cs of problem.caseStudies) {
        items.push({ caseStudy: cs, problem });
      }
    }
    return items.sort((a, b) => b.caseStudy.publishedYear - a.caseStudy.publishedYear);
  }, [problems]);

  const companies = useMemo(() => {
    const set = new Set<string>();
    for (const item of allArticles) {
      set.add(item.caseStudy.company);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allArticles]);

  const jumpCompanies = useMemo(() => {
    const featured = FEATURED_COMPANIES.filter((c) => companies.includes(c));
    return featured.length > 0 ? featured : companies.slice(0, 5);
  }, [companies]);

  const { problemSearch, problemBySlug, articleSearch, articleById } = useMemo(
    () => buildSearchIndices(problems, allArticles),
    [problems, allArticles],
  );

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

  const detectedCompany = useMemo(
    () => detectCompanyInQuery(trimmedQuery, companies),
    [trimmedQuery, companies],
  );

  const activeDetectedCompany =
    detectedCompany && detectedCompany !== dismissedCompany ? detectedCompany : null;

  const matchingProblems = useMemo(() => {
    if (!isSearching) return [];
    return problemSearch
      .search(trimmedQuery)
      .map((r) => problemBySlug.get(r.id))
      .filter((p): p is Problem => Boolean(p));
  }, [isSearching, trimmedQuery, problemSearch, problemBySlug]);

  const matchingArticles = useMemo(() => {
    if (!isSearching) return [];
    const raw = articleSearch
      .search(trimmedQuery)
      .map((r) => articleById.get(r.id))
      .filter((item): item is ArticleItem => Boolean(item));

    if (activeDetectedCompany) {
      const filtered = raw.filter(
        (item) => item.caseStudy.company.toLowerCase() === activeDetectedCompany.toLowerCase(),
      );
      if (filtered.length > 0) return filtered;
    }
    return raw;
  }, [isSearching, trimmedQuery, articleSearch, articleById, activeDetectedCompany]);

  const flatEntries = useMemo<PaletteEntry[]>(() => {
    if (!isSearching) {
      return [
        ...SUGGESTED_QUESTIONS.map(
          (text): PaletteEntry => ({ kind: 'question', id: `q:${text}`, text }),
        ),
        ...problems.map(
          (problem): PaletteEntry => ({ kind: 'problem', id: `p:${problem.slug}`, problem }),
        ),
        ...jumpCompanies.map(
          (company): PaletteEntry => ({ kind: 'company', id: `c:${company}`, company }),
        ),
      ];
    }

    return [
      ...matchingProblems.map(
        (problem): PaletteEntry => ({ kind: 'problem', id: `p:${problem.slug}`, problem }),
      ),
      ...matchingArticles.slice(0, 10).map(
        (item): PaletteEntry => ({ kind: 'article', id: `a:${item.caseStudy.id}`, item }),
      ),
    ];
  }, [isSearching, problems, jumpCompanies, matchingProblems, matchingArticles]);

  const activeEntry = flatEntries[activeIndex];

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const executeEntry = (entry: PaletteEntry) => {
    if (entry.kind === 'question') {
      setQuery(entry.text);
      setDismissedCompany(null);
      setActiveIndex(0);
      inputRef.current?.focus();
      return;
    }
    if (entry.kind === 'company') {
      setQuery(entry.company);
      setDismissedCompany(null);
      setActiveIndex(0);
      inputRef.current?.focus();
      return;
    }
    if (entry.kind === 'problem') {
      onClose();
      navigate(`/problems/${entry.problem.slug}`);
      return;
    }
    if (entry.kind === 'article') {
      onOpenArticle(entry.item);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'ArrowDown') {
      if (flatEntries.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatEntries.length);
    } else if (e.key === 'ArrowUp') {
      if (flatEntries.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
    } else if (e.key === 'Enter') {
      if (document.activeElement !== inputRef.current) {
        return;
      }
      if (activeEntry) {
        e.preventDefault();
        executeEntry(activeEntry);
      }
    }
  };

  const questionsOffset = 0;
  const problemsEmptyOffset = SUGGESTED_QUESTIONS.length;
  const companiesOffset = problemsEmptyOffset + problems.length;
  const searchProblemsOffset = 0;
  const searchArticlesOffset = matchingProblems.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/45 px-4 pt-[10vh] backdrop-blur-xs sm:pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette Search"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="animate-modal-in flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-600 dark:border-zinc-800 dark:focus-within:ring-indigo-400">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setDismissedCompany(null);
              setActiveIndex(0);
            }}
            placeholder="Search problems, stacks, companies, or ask a question..."
            aria-label="Command palette search input"
            aria-describedby={activeStatusId}
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
          />
          {activeDetectedCompany && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {activeDetectedCompany}
              <button
                type="button"
                data-palette-clear="true"
                onClick={() => {
                  setDismissedCompany(activeDetectedCompany);
                  inputRef.current?.focus();
                }}
                aria-label={`Remove ${activeDetectedCompany} filter`}
                className="rounded-full p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {query && (
            <button
              type="button"
              data-palette-clear="true"
              onClick={() => {
                setQuery('');
                setDismissedCompany(null);
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden shrink-0 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 sm:inline-block">
            Esc
          </kbd>
        </div>

        <div id={activeStatusId} role="status" className="sr-only">
          {activeEntry ? `Active result ${activeIndex + 1}: ${getEntryLabel(activeEntry)}` : ''}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-2.5">
          {!isSearching ? (
            <div className="space-y-4">
              {/* Suggested Questions */}
              <div>
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  Suggested Questions
                </div>
                <div className="space-y-0.5">
                  {SUGGESTED_QUESTIONS.map((q, qIdx) => {
                    const idx = questionsOffset + qIdx;
                    const isActive = activeIndex === idx;
                    return (
                      <button
                        key={q}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeEntry({ kind: 'question', id: `q:${q}`, text: q })}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                            : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                          <span className="font-medium">{q}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Popular Problems */}
              <div>
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  Popular Problems
                </div>
                <div className="space-y-0.5">
                  {problems.map((problem, pIdx) => {
                    const idx = problemsEmptyOffset + pIdx;
                    const isActive = activeIndex === idx;
                    const theme = getCategoryTheme(problem.slug);
                    const Icon = theme.Icon;
                    return (
                      <button
                        key={problem.slug}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() =>
                          executeEntry({ kind: 'problem', id: `p:${problem.slug}`, problem })
                        }
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                            : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${theme.iconBgClass} ${theme.iconTextClass}`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">
                            {problem.title}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {(() => {
                            const count = getProblemStudyCount(problem, problems);
                            return `${count} ${count === 1 ? 'study' : 'studies'}`;
                          })()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Jump to Company */}
              {jumpCompanies.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    Jump to Company
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-2.5 pb-1">
                    {jumpCompanies.map((company, cIdx) => {
                      const idx = companiesOffset + cIdx;
                      const isActive = activeIndex === idx;
                      return (
                        <button
                          key={company}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() =>
                            executeEntry({ kind: 'company', id: `c:${company}`, company })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            isActive
                              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <CompanyBadge company={company} size="xs" />
                          <span>{company}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : flatEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
              <Building2 className="mx-auto mb-2 h-5 w-5 text-zinc-400" />
              No matching problems or articles found for &ldquo;{trimmedQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-4">
              {matchingProblems.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    Problems ({matchingProblems.length})
                  </div>
                  <div className="space-y-0.5">
                    {matchingProblems.map((problem, pIdx) => {
                      const idx = searchProblemsOffset + pIdx;
                      const isActive = activeIndex === idx;
                      const theme = getCategoryTheme(problem.slug);
                      const Icon = theme.Icon;
                      return (
                        <button
                          key={problem.slug}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() =>
                            executeEntry({ kind: 'problem', id: `p:${problem.slug}`, problem })
                          }
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                              : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${theme.iconBgClass} ${theme.iconTextClass}`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                                {problem.title}
                              </div>
                              <div className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                {problem.description}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                            {getProblemStudyCount(problem, problems)} studies
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchingArticles.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    Articles ({matchingArticles.length})
                  </div>
                  <div className="space-y-0.5">
                    {matchingArticles.slice(0, 10).map((item, aIdx) => {
                      const idx = searchArticlesOffset + aIdx;
                      const isActive = activeIndex === idx;
                      const { caseStudy: cs, problem } = item;
                      return (
                        <button
                          key={cs.id}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() =>
                            executeEntry({ kind: 'article', id: `a:${cs.id}`, item })
                          }
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                              : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <CompanyBadge company={cs.company} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                  {cs.company}
                                </span>
                                <span className="text-zinc-400">·</span>
                                <span className="truncate font-medium text-zinc-700 dark:text-zinc-300">
                                  {cs.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                <FileText className="h-3 w-3 shrink-0" />
                                <span className="truncate">{problem.title}</span>
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                            {cs.publishedYear}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50/80 px-4 py-2 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
          <div className="font-mono">
            ↑↓ Navigate · ↵ Open · Esc Close
          </div>
          <div className="hidden font-mono sm:block">
            {isSearching ? `${flatEntries.length} results` : `${problems.length} problems`}
          </div>
        </div>
      </div>
    </div>
  );
}
