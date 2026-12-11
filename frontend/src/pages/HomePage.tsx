import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, Layers, FileText, ArrowUpDown } from 'lucide-react';
import { useProblems } from '../context/ProblemsContext';
import { useCommandPalette, useShortcutKeycap } from '../context/CommandPaletteContext';
import { CaseStudyDrawer } from '../components/CaseStudyDrawer';
import { CompanyBadge } from '../components/CompanyBadge';
import { getCategoryTheme } from '../utils/categoryTheme';
import { getProblemStudyCount, type ArticleItem } from '../utils/problemSearch';
import type { Problem } from '../types/problem';

export function HomePage() {
  const { problems, generatedAt } = useProblems();
  const { openPalette } = useCommandPalette();
  const shortcutKeycap = useShortcutKeycap();

  const [activeTab, setActiveTab] = useState<'problems' | 'articles'>('problems');
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [articleSort, setArticleSort] = useState<'newest' | 'classic'>('newest');
  const [drawerItem, setDrawerItem] = useState<ArticleItem | null>(null);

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

  const filteredAllArticles = useMemo(() => {
    const base = selectedCompany
      ? allArticles.filter((item) => item.caseStudy.company === selectedCompany)
      : allArticles;
    if (articleSort === 'classic') {
      return [...base].sort((a, b) => a.caseStudy.publishedYear - b.caseStudy.publishedYear);
    }
    return base;
  }, [allArticles, selectedCompany, articleSort]);

  return (
    <div className="space-y-10">
      {/* Centered Hero with Live Metadata Pill & Command Palette Trigger */}
      <section className="mx-auto max-w-2xl space-y-5 pt-2 text-center sm:pt-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/90 bg-white/80 px-2.5 py-1 text-xs font-medium text-zinc-600 shadow-2xs backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 sm:px-3">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="font-mono text-[10px] sm:text-[11px]">
            {allArticles.length} Case Studies · {companies.length} Teams ·{' '}
            {generatedAt
              ? `Updated ${new Date(generatedAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}`
              : 'Bundled Snapshot'}
          </span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-4xl">
          Compare production engineering trade-offs, side by side.
        </h1>

        <p className="mx-auto max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Explore how top engineering teams solved real scaling bottlenecks—stack
          transitions, scale metrics, and architectural trade-offs.
        </p>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => openPalette()}
            aria-label="Open search command palette"
            className="group mx-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white/95 px-4 py-3 text-left text-sm text-zinc-500 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400 dark:hover:border-zinc-700 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search className="h-4 w-4 shrink-0 text-zinc-400 transition-colors group-hover:text-zinc-700 dark:group-hover:text-zinc-200" />
              <span className="truncate">
                Search problems, stacks, or ask a question...
              </span>
            </span>
            <kbd className="hidden shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 sm:inline-flex">
              {shortcutKeycap}
            </kbd>
          </button>
        </div>
      </section>

      {/* Browse Tabs */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-3 dark:border-zinc-800/80">
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900/80"
            role="group"
            aria-label="Browse view"
          >
            <button
              type="button"
              aria-pressed={activeTab === 'problems'}
              onClick={() => setActiveTab('problems')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer sm:text-sm ${
                activeTab === 'problems'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              Compare Problems ({problems.length})
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'articles'}
              onClick={() => setActiveTab('articles')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all cursor-pointer sm:text-sm ${
                activeTab === 'articles'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              All Articles ({allArticles.length})
            </button>
          </div>

          {activeTab === 'articles' && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <ArrowUpDown className="ml-2 h-3 w-3 text-zinc-400" />
              <button
                type="button"
                onClick={() => setArticleSort('newest')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  articleSort === 'newest'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Newest
              </button>
              <button
                type="button"
                onClick={() => setArticleSort('classic')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  articleSort === 'classic'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Classic
              </button>
            </div>
          )}
        </div>

        {activeTab === 'problems' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {problems.map((problem) => (
              <ProblemCard
                key={problem.slug}
                problem={problem}
                studyCount={getProblemStudyCount(problem, problems)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  selectedCompany === null
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                All
              </button>
              {companies.map((company) => (
                <button
                  key={company}
                  type="button"
                  onClick={() =>
                    setSelectedCompany(selectedCompany === company ? null : company)
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    selectedCompany === company
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <CompanyBadge company={company} size="xs" />
                  <span>{company}</span>
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {filteredAllArticles.map((item) => (
                <ArticleCard
                  key={item.caseStudy.id}
                  item={item}
                  onClick={() => setDrawerItem(item)}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      <CaseStudyDrawer
        caseStudy={drawerItem?.caseStudy ?? null}
        problemTitle={drawerItem?.problem.title ?? ''}
        problemSlug={drawerItem?.problem.slug}
        onClose={() => setDrawerItem(null)}
      />
    </div>
  );
}

function ProblemCard({ problem, studyCount }: { problem: Problem; studyCount: number }) {
  const companies = Array.from(new Set(problem.caseStudies.map((cs) => cs.company)));
  const theme = getCategoryTheme(problem.slug);
  const Icon = theme.Icon;

  return (
    <Link
      to={`/problems/${problem.slug}`}
      className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200/90 bg-white/95 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-zinc-700"
    >
      <div className={`absolute inset-x-0 top-0 h-0.5 ${theme.accentBarClass}`} />

      <div className="space-y-3 pt-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${theme.iconBgClass} ${theme.iconTextClass}`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <h3 className="text-base font-semibold text-zinc-900 group-hover:underline dark:text-zinc-100">
              {problem.title}
            </h3>
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100" />
        </div>

        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {problem.description}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-zinc-500 dark:text-zinc-400">
          <Layers className="h-3.5 w-3.5" />
          {studyCount} case {studyCount === 1 ? 'study' : 'studies'}
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {companies.slice(0, 4).map((company) => (
            <span
              key={company}
              className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {company}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

function ArticleCard({ item, onClick }: { item: ArticleItem; onClick: () => void }) {
  const { caseStudy, problem } = item;
  const isRecent = caseStudy.publishedYear >= 2025;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col justify-between rounded-xl border border-zinc-200/90 bg-white/95 p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-zinc-700 cursor-pointer"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
            <CompanyBadge company={caseStudy.company} size="sm" />
            <span>{caseStudy.company}</span>
          </span>
          <div className="flex items-center gap-1.5">
            {isRecent && (
              <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                New
              </span>
            )}
            <span className="font-mono text-zinc-500 dark:text-zinc-400">
              {caseStudy.publishedYear}
            </span>
          </div>
        </div>
        <h3 className="text-sm font-semibold text-zinc-900 group-hover:underline dark:text-zinc-100">
          {caseStudy.title}
        </h3>
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {caseStudy.chosenApproach}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          <FileText className="h-3 w-3" />
          {problem.title}
        </span>
        <div className="flex flex-wrap gap-1">
          {caseStudy.newStack.slice(0, 3).map((tech) => {
            const isAdded = !caseStudy.previousStack.includes(tech);
            return (
              <span
                key={tech}
                className={
                  isAdded
                    ? 'rounded border border-emerald-500/20 bg-emerald-500/8 px-1.5 py-0.5 font-mono text-[11px] text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/12 dark:text-emerald-300'
                    : 'rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                }
              >
                {isAdded ? `+ ${tech}` : tech}
              </span>
            );
          })}
        </div>
      </div>
    </button>
  );
}
