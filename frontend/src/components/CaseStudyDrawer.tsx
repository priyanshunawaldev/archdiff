import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, ExternalLink, ArrowRight, GitBranch, BookOpen } from 'lucide-react';
import type { CaseStudy } from '../types/problem';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { CompanyBadge } from './CompanyBadge';

interface CaseStudyDrawerProps {
  caseStudy: CaseStudy | null;
  problemTitle?: string;
  problemSlug?: string;
  onClose: () => void;
}

export function CaseStudyDrawer({
  caseStudy,
  problemTitle,
  problemSlug,
  onClose,
}: CaseStudyDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  useDialogFocus(Boolean(caseStudy), drawerRef, onClose);

  if (!caseStudy) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-drawer-title"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="animate-drawer-in flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <CompanyBadge company={caseStudy.company} size="sm" />
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                {caseStudy.company}
              </span>
              <span className="font-mono text-xs text-zinc-400">
                {caseStudy.publishedYear}
              </span>
            </div>
            <h2
              id="case-study-drawer-title"
              className="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {caseStudy.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study details"
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm">
          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Summary
            </h3>
            <p className="mt-1.5 leading-relaxed text-zinc-700 dark:text-zinc-300">
              {caseStudy.summary}
            </p>
          </div>

          <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Scale Metric
            </div>
            <div className="mt-1 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
              {caseStudy.scaleMetric}
            </div>
          </div>

          {caseStudy.evolutionNote && (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <GitBranch className="h-3.5 w-3.5" />
                Architectural Evolution
              </div>
              <p className="mt-1 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                {caseStudy.evolutionNote}
              </p>
            </div>
          )}

          {caseStudy.stackTransitions.length > 0 && (
            <div>
              <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Stack Evolution Timeline
              </h3>
              <ol className="relative mt-3 space-y-4 pl-5 before:absolute before:bottom-1.5 before:left-[5px] before:top-1.5 before:w-px before:bg-zinc-200 dark:before:bg-zinc-800">
                {caseStudy.stackTransitions.map((step, idx) => {
                  const isLatest = idx === caseStudy.stackTransitions.length - 1;
                  return (
                    <li key={idx} className="relative">
                      <span
                        className={`absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-zinc-900 ${
                          isLatest
                            ? 'bg-emerald-500 ring-2 ring-emerald-500/20'
                            : 'bg-zinc-400 dark:bg-zinc-500'
                        }`}
                      />
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                        <span className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {step.year}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded border border-rose-500/20 bg-rose-500/8 px-1.5 py-0.5 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                          - {step.fromTech}
                        </span>
                        <ArrowRight className="h-3 w-3 text-zinc-400" />
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                          + {step.toTech}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {step.reason}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Key Trade-offs
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {caseStudy.keyTradeoffs.map((tradeoff, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-zinc-400" />
                  <span>{tradeoff}</span>
                </li>
              ))}
            </ul>
          </div>

          {caseStudy.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {caseStudy.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-zinc-200 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
          {caseStudy.thingsToKnow && caseStudy.thingsToKnow.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-indigo-200/70 bg-indigo-50/45 p-3.5 dark:border-indigo-500/20 dark:bg-indigo-950/20">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <BookOpen className="h-3.5 w-3.5" />
                Things to Know Before Reading
              </h3>
              <div className="grid gap-2">
                {caseStudy.thingsToKnow.map((concept) => (
                  <div
                    key={concept.term}
                    className="rounded-lg border border-indigo-200/60 bg-white/90 p-2.5 shadow-2xs dark:border-indigo-500/15 dark:bg-zinc-900/80"
                  >
                    <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {concept.term}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {concept.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          {problemSlug && (
            <Link
              to={`/problems/${problemSlug}`}
              onClick={onClose}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Compare with other {problemTitle || 'related'} studies
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <a
            href={caseStudy.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Read Original Engineering Post
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
