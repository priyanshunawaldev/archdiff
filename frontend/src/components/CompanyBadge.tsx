const COMPANY_TINTS = [
  'bg-indigo-500/12 text-indigo-700 border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/25',
  'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25',
  'bg-amber-500/12 text-amber-800 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
  'bg-cyan-500/12 text-cyan-800 border-cyan-500/25 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-400/25',
  'bg-violet-500/12 text-violet-700 border-violet-500/25 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/25',
  'bg-rose-500/12 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25',
  'bg-sky-500/12 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/25',
  'bg-zinc-500/12 text-zinc-800 border-zinc-500/25 dark:bg-zinc-500/20 dark:text-zinc-200 dark:border-zinc-400/25',
];

function hashCompany(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash % COMPANY_TINTS.length;
}

function getInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return company.slice(0, 1).toUpperCase();
}

interface CompanyBadgeProps {
  company: string;
  size?: 'xs' | 'sm' | 'md';
}

export function CompanyBadge({ company, size = 'sm' }: CompanyBadgeProps) {
  const tint = COMPANY_TINTS[hashCompany(company.toLowerCase())];
  const sizeClass =
    size === 'xs'
      ? 'h-4 w-4 text-[9px] rounded'
      : size === 'md'
        ? 'h-6 w-6 text-[11px] rounded-md'
        : 'h-5 w-5 text-[10px] rounded-md';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border font-mono font-semibold select-none ${sizeClass} ${tint}`}
    >
      {getInitials(company)}
    </span>
  );
}
