import { useRef, useState } from 'react';
import { X, Copy, Check, ArrowDown, ExternalLink } from 'lucide-react';
import type { CaseStudy } from '../types/problem';
import { useDialogFocus } from '../hooks/useDialogFocus';

function escapeMarkdownCell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
}

function buildMarkdown(problemTitle: string, selectedStudies: CaseStudy[]): string {
  const header = `## ${problemTitle} — Architecture Comparison\n\n`;
  const tableHeader =
    '| Company | Chosen Approach | Stack Transition | Scale Metric | Key Trade-offs | Source |\n| --- | --- | --- | --- | --- | --- |\n';
  const rows = selectedStudies
    .map((cs) => {
      const stack =
        cs.previousStack.length > 0
          ? `${cs.previousStack.join(', ')} -> ${cs.newStack.join(', ')}`
          : cs.newStack.join(', ');
      const tradeoffs = escapeMarkdownCell(cs.keyTradeoffs.join('; '));
      const company = escapeMarkdownCell(cs.company);
      const approach = escapeMarkdownCell(cs.chosenApproach);
      const escapedStack = escapeMarkdownCell(stack);
      const scale = escapeMarkdownCell(cs.scaleMetric);
      const url = escapeMarkdownCell(cs.sourceUrl);
      return `| **${company}** (${cs.publishedYear}) | ${approach} | \`${escapedStack}\` | \`${scale}\` | ${tradeoffs} | [Post](${url}) |`;
    })
    .join('\n');

  return header + tableHeader + rows;
}

interface CompareDiffDrawerProps {
  isOpen: boolean;
  problemTitle: string;
  selectedStudies: CaseStudy[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

export function CompareDiffDrawer(props: CompareDiffDrawerProps) {
  if (!props.isOpen || props.selectedStudies.length === 0) return null;
  return <OpenCompareDiffDrawer {...props} />;
}

function OpenCompareDiffDrawer({
  problemTitle,
  selectedStudies,
  onClose,
  onRemove,
}: Omit<CompareDiffDrawerProps, 'isOpen'>) {
  const [copied, setCopied] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  useDialogFocus(true, drawerRef, onClose);

  const handleCopyMarkdown = async () => {
    const markdown = buildMarkdown(problemTitle, selectedStudies);
    try {
      await navigator.clipboard.writeText(markdown);
      setShowFallback(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setShowFallback(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-diff-title"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-t-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <h2
              id="compare-diff-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              Side-by-Side Diff ({selectedStudies.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {problemTitle}
            </p>
          </div>

          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex min-w-[180px] items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied RFC Markdown</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy as Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison drawer"
              className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showFallback && (
          <div className="border-b border-zinc-200 bg-amber-50/70 px-5 py-3 dark:border-zinc-800 dark:bg-amber-950/20">
            <p className="mb-1.5 text-xs font-medium text-amber-800 dark:text-amber-200">
              Clipboard access unavailable — copy the generated Markdown below:
            </p>
            <textarea
              readOnly
              rows={4}
              value={buildMarkdown(problemTitle, selectedStudies)}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-md border border-zinc-300 bg-white p-2 font-mono text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          <div
            className={`grid grid-cols-1 gap-4 md:grid-rows-[auto_auto_auto_auto_auto] ${
              selectedStudies.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
            }`}
          >
            {selectedStudies.map((cs) => (
              <div
                key={cs.id}
                className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-950/50 md:row-span-5 md:grid md:grid-rows-subgrid"
              >
                <div className="flex items-start justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {cs.company}
                      </h3>
                      <span className="font-mono text-xs text-zinc-500">
                        {cs.publishedYear}
                      </span>
                    </div>
                    <a
                      href={cs.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    >
                      Original post
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(cs.id)}
                    aria-label={`Remove ${cs.company} from comparison`}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="text-xs">
                  <div className="font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Chosen Approach
                  </div>
                  <p className="mt-1 text-zinc-800 dark:text-zinc-200">
                    {cs.chosenApproach}
                  </p>
                </div>

                <div className="text-xs">
                  <div className="font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Stack Transition
                  </div>
                  <div className="mt-1.5 flex flex-col items-start gap-1 font-mono">
                    {cs.previousStack.length > 0 && (
                      <>
                        <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {cs.previousStack.join(', ')}
                        </span>
                        <ArrowDown className="ml-1 h-3 w-3 text-zinc-400" />
                      </>
                    )}
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-zinc-100 dark:border dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                      {cs.newStack.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="text-xs">
                  <div className="font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Scale Metric
                  </div>
                  <div className="mt-1 font-mono text-zinc-800 dark:text-zinc-200">
                    {cs.scaleMetric}
                  </div>
                </div>

                <div className="text-xs">
                  <div className="font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Key Trade-offs
                  </div>
                  <ul className="mt-1 space-y-1 text-zinc-700 dark:text-zinc-300">
                    {cs.keyTradeoffs.map((t, idx) => (
                      <li key={idx}>• {t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
