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
