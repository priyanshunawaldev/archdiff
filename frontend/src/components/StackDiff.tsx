import { ArrowDown, ArrowRight } from 'lucide-react';

interface StackDiffProps {
  previousStack: string[];
  newStack: string[];
  layout?: 'inline' | 'stacked';
}

export function StackDiff({ previousStack, newStack, layout = 'inline' }: StackDiffProps) {
  const isStacked = layout === 'stacked';

  return (
    <div
      className={
        isStacked
          ? 'flex flex-col items-start gap-1 font-mono text-xs'
          : 'flex flex-wrap items-center gap-1.5 font-mono text-xs'
      }
    >
      {previousStack.length > 0 && (
        <>
          <span className="inline-flex items-center gap-1 rounded border border-rose-500/20 bg-rose-500/8 px-1.5 py-0.5 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
            <span className="select-none opacity-75">-</span>
            <span>{previousStack.join(', ')}</span>
          </span>
          {isStacked ? (
            <ArrowDown className="ml-1.5 h-3 w-3 shrink-0 text-zinc-400" />
          ) : (
            <ArrowRight className="h-3 w-3 shrink-0 text-zinc-400" />
          )}
        </>
      )}
      <span className="inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
        <span className="select-none opacity-80">+</span>
        <span>{newStack.join(', ')}</span>
      </span>
    </div>
  );
}
