import {
  Database,
  Gauge,
  Radio,
  ArrowLeftRight,
  Layers,
  Lock,
  Workflow,
  Search,
  Activity,
  Globe,
  Hammer,
  Network,
  ListOrdered,
  CreditCard,
  FileCode2,
  type LucideIcon,
} from 'lucide-react';
import type { CanonicalProblemSlug } from '../types/problem';

export interface CategoryTheme {
  accentBarClass: string;
  iconBgClass: string;
  iconTextClass: string;
  Icon: LucideIcon;
}

const THEME_MAP: Record<CanonicalProblemSlug, CategoryTheme> = {
  'database-sharding': {
    accentBarClass: 'bg-indigo-500/80 dark:bg-indigo-400/80',
    iconBgClass: 'bg-indigo-500/10 border-indigo-500/20 dark:bg-indigo-500/15 dark:border-indigo-400/25',
    iconTextClass: 'text-indigo-600 dark:text-indigo-300',
    Icon: Database,
  },
  'distributed-rate-limiting': {
    accentBarClass: 'bg-amber-500/80 dark:bg-amber-400/80',
    iconBgClass: 'bg-amber-500/10 border-amber-500/20 dark:bg-amber-500/15 dark:border-amber-400/25',
    iconTextClass: 'text-amber-700 dark:text-amber-300',
    Icon: Gauge,
  },
  'real-time-messaging': {
    accentBarClass: 'bg-cyan-500/80 dark:bg-cyan-400/80',
    iconBgClass: 'bg-cyan-500/10 border-cyan-500/20 dark:bg-cyan-500/15 dark:border-cyan-400/25',
    iconTextClass: 'text-cyan-700 dark:text-cyan-300',
    Icon: Radio,
  },
  'zero-downtime-migrations': {
    accentBarClass: 'bg-emerald-500/80 dark:bg-emerald-400/80',
    iconBgClass: 'bg-emerald-500/10 border-emerald-500/20 dark:bg-emerald-500/15 dark:border-emerald-400/25',
    iconTextClass: 'text-emerald-700 dark:text-emerald-300',
    Icon: ArrowLeftRight,
  },
  'caching-and-invalidation': {
    accentBarClass: 'bg-violet-500/80 dark:bg-violet-400/80',
    iconBgClass: 'bg-violet-500/10 border-violet-500/20 dark:bg-violet-500/15 dark:border-violet-400/25',
    iconTextClass: 'text-violet-700 dark:text-violet-300',
    Icon: Layers,
  },
  'distributed-locking': {
    accentBarClass: 'bg-violet-500/80 dark:bg-violet-400/80',
    iconBgClass: 'bg-violet-500/10 border-violet-500/20 dark:bg-violet-500/15 dark:border-violet-400/25',
    iconTextClass: 'text-violet-700 dark:text-violet-300',
    Icon: Lock,
  },
  'event-driven-architecture': {
    accentBarClass: 'bg-indigo-500/80 dark:bg-indigo-400/80',
    iconBgClass: 'bg-indigo-500/10 border-indigo-500/20 dark:bg-indigo-500/15 dark:border-indigo-400/25',
    iconTextClass: 'text-indigo-600 dark:text-indigo-300',
    Icon: Workflow,
  },
  'search-indexing': {
    accentBarClass: 'bg-cyan-500/80 dark:bg-cyan-400/80',
    iconBgClass: 'bg-cyan-500/10 border-cyan-500/20 dark:bg-cyan-500/15 dark:border-cyan-400/25',
    iconTextClass: 'text-cyan-700 dark:text-cyan-300',
    Icon: Search,
  },
  'observability-and-tracing': {
    accentBarClass: 'bg-emerald-500/80 dark:bg-emerald-400/80',
    iconBgClass: 'bg-emerald-500/10 border-emerald-500/20 dark:bg-emerald-500/15 dark:border-emerald-400/25',
    iconTextClass: 'text-emerald-700 dark:text-emerald-300',
    Icon: Activity,
  },
  'multi-region-replication': {
    accentBarClass: 'bg-indigo-500/80 dark:bg-indigo-400/80',
    iconBgClass: 'bg-indigo-500/10 border-indigo-500/20 dark:bg-indigo-500/15 dark:border-indigo-400/25',
    iconTextClass: 'text-indigo-600 dark:text-indigo-300',
    Icon: Globe,
  },
  'ci-cd-and-build-systems': {
    accentBarClass: 'bg-amber-500/80 dark:bg-amber-400/80',
    iconBgClass: 'bg-amber-500/10 border-amber-500/20 dark:bg-amber-500/15 dark:border-amber-400/25',
    iconTextClass: 'text-amber-700 dark:text-amber-300',
    Icon: Hammer,
  },
  'load-balancing-and-routing': {
    accentBarClass: 'bg-cyan-500/80 dark:bg-cyan-400/80',
    iconBgClass: 'bg-cyan-500/10 border-cyan-500/20 dark:bg-cyan-500/15 dark:border-cyan-400/25',
    iconTextClass: 'text-cyan-700 dark:text-cyan-300',
    Icon: Network,
  },
  'queueing-and-backpressure': {
    accentBarClass: 'bg-violet-500/80 dark:bg-violet-400/80',
    iconBgClass: 'bg-violet-500/10 border-violet-500/20 dark:bg-violet-500/15 dark:border-violet-400/25',
    iconTextClass: 'text-violet-700 dark:text-violet-300',
    Icon: ListOrdered,
  },
  'idempotency-and-payments': {
    accentBarClass: 'bg-emerald-500/80 dark:bg-emerald-400/80',
    iconBgClass: 'bg-emerald-500/10 border-emerald-500/20 dark:bg-emerald-500/15 dark:border-emerald-400/25',
    iconTextClass: 'text-emerald-700 dark:text-emerald-300',
    Icon: CreditCard,
  },
  'schema-evolution': {
    accentBarClass: 'bg-violet-500/80 dark:bg-violet-400/80',
    iconBgClass: 'bg-violet-500/10 border-violet-500/20 dark:bg-violet-500/15 dark:border-violet-400/25',
    iconTextClass: 'text-violet-700 dark:text-violet-300',
    Icon: FileCode2,
  },
  other: {
    accentBarClass: 'bg-slate-400/80 dark:bg-slate-500/80',
    iconBgClass: 'bg-slate-500/10 border-slate-500/20 dark:bg-slate-500/15 dark:border-slate-400/25',
    iconTextClass: 'text-slate-700 dark:text-slate-300',
    Icon: Layers,
  },
};

export function getCategoryTheme(slug: CanonicalProblemSlug): CategoryTheme {
  return THEME_MAP[slug] ?? THEME_MAP.other;
}
