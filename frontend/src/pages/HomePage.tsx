import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MiniSearch from 'minisearch';
import { Search, ArrowRight, Layers, X, FileText } from 'lucide-react';
import { useProblems } from '../context/ProblemsContext';
import { CaseStudyDrawer } from '../components/CaseStudyDrawer';
import type { CaseStudy, Problem } from '../types/problem';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'could', 'did',
  'do', 'does', 'for', 'from', 'how', 'in', 'is', 'it', 'of', 'on', 'or',
  'should', 'that', 'the', 'their', 'they', 'this', 'to', 'was', 'were',
  'what', 'when', 'where', 'which', 'who', 'why', 'with', 'would',
]);

function tokenizeWithoutStopWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9.+-]+/i)
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token));
}

interface ProblemSearchDoc {
  slug: string;
  title: string;
  description: string;
  companies: string;
  stacks: string;
  tags: string;
  sampleQuestions: string;
  summary: string;
}

interface ArticleItem {
  caseStudy: CaseStudy;
  problem: Problem;
}

interface ArticleSearchDoc {
  id: string;
  title: string;
  summary: string;
  chosenApproach: string;
  company: string;
  stacks: string;
  tags: string;
  sampleQuestions: string;
}

export function HomePage() {
  const { problems } = useProblems();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'problems' | 'articles'>('problems');
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [dismissedDetectedCompany, setDismissedDetectedCompany] = useState<string | null>(null);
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

  const { problemSearch, problemBySlug, articleSearch, articleById } = useMemo(() => {
    const pSearch = new MiniSearch<ProblemSearchDoc>({
      idField: 'slug',
      fields: ['title', 'description', 'companies', 'stacks', 'tags', 'sampleQuestions', 'summary'],
      storeFields: ['slug'],
      tokenize: tokenizeWithoutStopWords,
      searchOptions: {
        boost: { title: 3, sampleQuestions: 2.5, stacks: 2, tags: 2, companies: 1.5 },
        combineWith: 'OR',
        fuzzy: 0.2,
        prefix: true,
      },
    });

    pSearch.addAll(
      problems.map((p) => ({
        slug: p.slug,
        title: p.title,
        description: p.description,
        companies: p.caseStudies.map((cs) => cs.company).join(' '),
        stacks: p.caseStudies.flatMap((cs) => [...cs.previousStack, ...cs.newStack]).join(' '),
        tags: p.caseStudies.flatMap((cs) => cs.tags).join(' '),
        sampleQuestions: p.caseStudies.flatMap((cs) => cs.sampleQuestions ?? []).join(' '),
        summary: p.caseStudies.map((cs) => cs.summary).join(' '),
      })),
    );

    const pMap = new Map<string, Problem>();
    for (const p of problems) {
      pMap.set(p.slug, p);
    }

    const aSearch = new MiniSearch<ArticleSearchDoc>({
      idField: 'id',
      fields: ['title', 'summary', 'chosenApproach', 'company', 'stacks', 'tags', 'sampleQuestions'],
      storeFields: ['id'],
      tokenize: tokenizeWithoutStopWords,
      searchOptions: {
        boost: {
          title: 3,
          sampleQuestions: 2.5,
          company: 2.5,
          chosenApproach: 2,
          stacks: 2,
          tags: 1.5,
        },
        combineWith: 'OR',
        fuzzy: 0.2,
        prefix: true,
      },
    });

    aSearch.addAll(
      allArticles.map(({ caseStudy: cs }) => ({
        id: cs.id,
        title: cs.title,
        summary: cs.summary,
        chosenApproach: cs.chosenApproach,
        company: cs.company,
        stacks: [...cs.previousStack, ...cs.newStack].join(' '),
        tags: cs.tags.join(' '),
        sampleQuestions: (cs.sampleQuestions ?? []).join(' '),
      })),
    );

    const aMap = new Map<string, ArticleItem>();
    for (const item of allArticles) {
      aMap.set(item.caseStudy.id, item);
    }

    return {
      problemSearch: pSearch,
      problemBySlug: pMap,
      articleSearch: aSearch,
      articleById: aMap,
    };
  }, [problems, allArticles]);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length > 0;

  const detectedCompany = useMemo(() => {
    if (!trimmedQuery) return null;
    const lower = trimmedQuery.toLowerCase();
    return (
      companies.find((c) => {
        const escaped = c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|\\W)${escaped}(?!\\w)`).test(lower);
      }) ?? null
    );
  }, [trimmedQuery, companies]);

  const activeDetectedCompany =
    detectedCompany && detectedCompany !== dismissedDetectedCompany ? detectedCompany : null;

  const matchingProblems = useMemo(() => {
    if (!isSearching) return problems;
    return problemSearch
      .search(trimmedQuery)
      .map((r) => problemBySlug.get(r.id))
      .filter((p): p is Problem => Boolean(p));
  }, [isSearching, trimmedQuery, problems, problemSearch, problemBySlug]);

  const matchingArticles = useMemo(() => {
    if (!isSearching) return [];
    const raw = articleSearch
      .search(trimmedQuery)
      .map((r) => articleById.get(r.id))
      .filter((item): item is ArticleItem => Boolean(item));

    if (activeDetectedCompany) {
      const companyFiltered = raw.filter(
        (item) => item.caseStudy.company.toLowerCase() === activeDetectedCompany.toLowerCase(),
      );
      if (companyFiltered.length > 0) return companyFiltered;
    }
    return raw;
  }, [isSearching, trimmedQuery, articleSearch, articleById, activeDetectedCompany]);

  const filteredAllArticles = useMemo(() => {
    if (!selectedCompany) return allArticles;
    return allArticles.filter((item) => item.caseStudy.company === selectedCompany);
  }, [allArticles, selectedCompany]);

  const quickQueries = [
    'database sharding',
    'how did Notion scale Postgres?',
    'rate limiting',
    'ScyllaDB',
    'Redis',
  ];

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setDismissedDetectedCompany(null);
  };

  return (
    <div className="space-y-8">
      <section className="max-w-2xl space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">
          Compare production engineering trade-offs, side by side.
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Search a scaling or architecture problem to see how top engineering
          teams solved it—stack transitions, scale metrics, and real trade-offs.
        </p>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Ask a question or search stacks (e.g. how did Notion scale Postgres?)..."
            aria-label="Search engineering problems and articles"
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 shadow-xs placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">Try:</span>
          {quickQueries.map((term) => {
            const isActive = trimmedQuery.toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                onClick={() => handleQueryChange(isActive ? '' : term)}
                className={`rounded-md border px-2 py-0.5 font-mono transition-colors cursor-pointer ${
                  isActive
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'
                }`}
              >
                {term}
              </button>
            );
          })}
        </div>
      </section>

      {isSearching ? (
        <div className="space-y-10">
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-2 dark:border-zinc-800">
              <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Matching Problems ({matchingProblems.length})
              </h2>
            </div>

            {matchingProblems.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No matching problem comparisons found.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {matchingProblems.map((problem) => (
                  <ProblemCard key={problem.slug} problem={problem} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Matching Articles ({matchingArticles.length})
                </h2>
                {activeDetectedCompany && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                    Company: {activeDetectedCompany}
                    <button
                      type="button"
                      onClick={() => setDismissedDetectedCompany(activeDetectedCompany)}
                      aria-label={`Remove ${activeDetectedCompany} filter`}
                      className="rounded-full p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>
            </div>

            {matchingArticles.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No matching articles found for &ldquo;{trimmedQuery}&rdquo;.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {matchingArticles.map((item) => (
                  <ArticleCard
                    key={item.caseStudy.id}
                    item={item}
                    onClick={() => setDrawerItem(item)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-2 dark:border-zinc-800">
            <div className="flex items-center gap-1" role="tablist" aria-label="Browse view">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'problems'}
                onClick={() => setActiveTab('problems')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'problems'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                Compare Problems ({problems.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'articles'}
                onClick={() => setActiveTab('articles')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === 'articles'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                All Articles ({allArticles.length})
              </button>
            </div>
          </div>

          {activeTab === 'problems' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {problems.map((problem) => (
                <ProblemCard key={problem.slug} problem={problem} />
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
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selectedCompany === company
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {company}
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
      )}

      <CaseStudyDrawer
        caseStudy={drawerItem?.caseStudy ?? null}
        problemTitle={drawerItem?.problem.title ?? ''}
        problemSlug={drawerItem?.problem.slug}
        onClose={() => setDrawerItem(null)}
      />
    </div>
  );
}

function ProblemCard({ problem }: { problem: Problem }) {
  const companies = Array.from(new Set(problem.caseStudies.map((cs) => cs.company)));

  return (
    <Link
      to={`/problems/${problem.slug}`}
      className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-400 hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-600"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-zinc-900 group-hover:underline dark:text-zinc-100">
            {problem.title}
          </h3>
          <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100" />
        </div>
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {problem.description}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
        <span className="inline-flex items-center gap-1 font-mono text-zinc-500 dark:text-zinc-400">
          <Layers className="h-3.5 w-3.5" />
          {problem.caseStudies.length} case{' '}
          {problem.caseStudies.length === 1 ? 'study' : 'studies'}
        </span>
        <div className="flex flex-wrap gap-1">
          {companies.slice(0, 4).map((company) => (
            <span
              key={company}
              className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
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
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 text-left transition-all hover:border-zinc-400 hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-600 cursor-pointer"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {caseStudy.company}
          </span>
          <span className="font-mono text-zinc-500 dark:text-zinc-400">
            {caseStudy.publishedYear}
          </span>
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
          {caseStudy.newStack.slice(0, 3).map((tech) => (
            <span
              key={tech}
              className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}
