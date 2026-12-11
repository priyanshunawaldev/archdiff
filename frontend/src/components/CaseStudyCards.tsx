import { ArrowDown, ExternalLink, GitBranch } from 'lucide-react';
import type { CaseStudy } from '../types/problem';

interface CaseStudyCardsProps {
  caseStudies: CaseStudy[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onInspect: (caseStudy: CaseStudy) => void;
}

export function CaseStudyCards({
  caseStudies,
  selectedIds,
  onToggleSelect,
  onInspect,
}: CaseStudyCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {caseStudies.map((cs) => {
        const isSelected = selectedIds.includes(cs.id);
        const isSelectionDisabled = !isSelected && selectedIds.length >= 3;

        return (
          <div
            key={cs.id}
            onClick={() => onInspect(cs)}
            className={`cursor-pointer rounded-lg border p-4 transition-colors ${
              isSelected
                ? 'border-zinc-900 bg-white dark:border-zinc-300 dark:bg-zinc-900'
                : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspect(cs);
                    }}
                    className="text-left font-semibold text-zinc-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 rounded dark:text-zinc-100"
                  >
                    {cs.company}
                  </button>
                  <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    {cs.publishedYear}
                  </span>
                  {cs.evolutionNote && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      <GitBranch className="h-3 w-3" />
                      Multi-era
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {cs.chosenApproach}
                </p>
              </div>

              <div
                className="flex items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <a
                  href={cs.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Read original post by ${cs.company}`}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <input
                  type="checkbox"
                  checked={isSelected}
                  disabled={isSelectionDisabled}
                  onChange={() => onToggleSelect(cs.id)}
                  aria-label={`Select ${cs.company} for comparison`}
                  className="h-4 w-4 cursor-pointer rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col items-start gap-1 font-mono text-xs">
              {cs.previousStack.length > 0 && (
                <>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {cs.previousStack.join(', ')}
                  </span>
                  <ArrowDown className="ml-1 h-3 w-3 text-zinc-400" />
                </>
              )}
              <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-zinc-100 dark:border dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                {cs.newStack.join(', ')}
              </span>
            </div>

            <div className="mt-3 rounded bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
              Scale: {cs.scaleMetric}
            </div>

            <ul className="mt-3 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
              {cs.keyTradeoffs.slice(0, 2).map((tradeoff, idx) => (
                <li key={idx} className="line-clamp-1">
                  • {tradeoff}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
