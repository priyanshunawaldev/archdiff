import MiniSearch from 'minisearch';
import type { CaseStudy, Problem } from '../types/problem';

export const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'could', 'did',
  'do', 'does', 'for', 'from', 'how', 'in', 'is', 'it', 'of', 'on', 'or',
  'should', 'that', 'the', 'their', 'they', 'this', 'to', 'was', 'were',
  'what', 'when', 'where', 'which', 'who', 'why', 'with', 'would',
]);

export function tokenizeWithoutStopWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9.+-]+/i)
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token));
}

export interface ProblemSearchDoc {
  slug: string;
  title: string;
  description: string;
  companies: string;
  stacks: string;
  tags: string;
  sampleQuestions: string;
  summary: string;
}

export interface ArticleItem {
  caseStudy: CaseStudy;
  problem: Problem;
}

export interface ArticleSearchDoc {
  id: string;
  title: string;
  summary: string;
  chosenApproach: string;
  company: string;
  stacks: string;
  tags: string;
  sampleQuestions: string;
}

export function buildSearchIndices(problems: Problem[], allArticles: ArticleItem[]) {
  const problemSearch = new MiniSearch<ProblemSearchDoc>({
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

  problemSearch.addAll(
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

  const problemBySlug = new Map<string, Problem>();
  for (const p of problems) {
    problemBySlug.set(p.slug, p);
  }

  const articleSearch = new MiniSearch<ArticleSearchDoc>({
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

  const uniqueArticles: ArticleItem[] = [];
  const articleById = new Map<string, ArticleItem>();
  for (const item of allArticles) {
    if (!articleById.has(item.caseStudy.id)) {
      articleById.set(item.caseStudy.id, item);
      uniqueArticles.push(item);
    }
  }

  articleSearch.addAll(
    uniqueArticles.map(({ caseStudy: cs }) => ({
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

  return {
    problemSearch,
    problemBySlug,
    articleSearch,
    articleById,
  };
}

export function detectCompanyInQuery(query: string, companies: string[]): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  return (
    companies.find((c) => {
      const escaped = c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|\\W)${escaped}(?!\\w)`).test(lower);
    }) ?? null
  );
}

export function getProblemStudyCount(problem: Problem, allProblems: Problem[]): number {
  const seenIds = new Set(problem.caseStudies.map((cs) => cs.id));
  for (const p of allProblems) {
    if (p.slug === problem.slug) continue;
    for (const cs of p.caseStudies) {
      if (cs.secondaryProblems?.includes(problem.slug)) {
        seenIds.add(cs.id);
      }
    }
  }
  return seenIds.size;
}
