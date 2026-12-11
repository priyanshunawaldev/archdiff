import { ArrowRight, ChevronRight, ExternalLink, GitBranch } from 'lucide-react';
import type { CaseStudy } from '../types/problem';

interface ComparisonTableProps {
  caseStudies: CaseStudy[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onInspect: (caseStudy: CaseStudy) => void;
}

export function ComparisonTable({
  caseStudies,
  selectedIds,
  onToggleSelect,
  onInspect,
}: ComparisonTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
            <th className="w-10 px-3 py-3 text-center">
              <span className="sr-only">Compare</span>
            </th>
            <th className="px-4 py-3">Company</th>
            <th className="px-4 py-3">Chosen Approach</th>
            <th className="px-4 py-3">Stack Transition</th>
            <th className="px-4 py-3">Scale Metric</th>
            <th className="px-4 py-3">Key Trade-offs</th>
            <th className="px-4 py-3 text-right">Year</th>
            <th className="w-8 px-2 py-3">
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {caseStudies.map((cs) => {
            const isSelected = selectedIds.includes(cs.id);
            const isSelectionDisabled = !isSelected && selectedIds.length >= 3;

            return (
              <tr
                key={cs.id}
                onClick={() => onInspect(cs)}
                className={`cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
                  isSelected ? 'bg-zinc-50/80 dark:bg-zinc-800/30' : ''
                }`}
              >
                <td
                  className="px-3 py-3.5 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={isSelectionDisabled}
                    onChange={() => onToggleSelect(cs.id)}
                    aria-label={`Select ${cs.company} for comparison`}
                    className="h-4 w-4 cursor-pointer rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </td>

                <td className="px-4 py-3.5 align-top">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {cs.company}
                    </span>
                    <a
                      href={cs.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Read original post by ${cs.company}`}
                      className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  {cs.evolutionNote && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      <GitBranch className="h-3 w-3" />
                      Multi-era
                    </span>
                  )}
                </td>

                <td className="max-w-xs px-4 py-3.5 align-top text-zinc-700 dark:text-zinc-300">
                  <p className="line-clamp-2 text-xs leading-relaxed">
                    {cs.chosenApproach}
                  </p>
                </td>

                <td className="px-4 py-3.5 align-top font-mono text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {cs.previousStack.length > 0 && (
                      <>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {cs.previousStack.join(', ')}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-zinc-400" />
                      </>
                    )}
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-zinc-100 dark:border dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                      {cs.newStack.join(', ')}
                    </span>
                  </div>
                </td>

                <td className="px-4 py-3.5 align-top font-mono text-xs text-zinc-700 dark:text-zinc-300">
                  {cs.scaleMetric}
                </td>

                <td className="max-w-xs px-4 py-3.5 align-top">
                  <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {cs.keyTradeoffs.slice(0, 2).map((tradeoff, idx) => (
                      <li key={idx} className="line-clamp-1">
                        • {tradeoff}
                      </li>
                    ))}
                  </ul>
                </td>

                <td className="px-4 py-3.5 align-top text-right font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {cs.publishedYear}
                </td>

                <td className="px-2 py-3.5 align-middle text-right">
                  <button
                    type="button"
                    aria-label={`Inspect ${cs.company} case study`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspect(cs);
                    }}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
