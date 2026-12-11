import { useRef } from 'react';
import { X, Mail, ExternalLink } from 'lucide-react';
import { siteConfig } from '../config/site';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h2
              id="about-modal-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              About &amp; Opt-out / Attribution
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {siteConfig.name} — {siteConfig.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <p>
            <strong>Transformative summaries only:</strong> {siteConfig.name} never republishes
            full engineering blog posts. Each entry contains concise, structured architectural
            facts (chosen approach, stack transitions, scale metrics, and trade-offs) for
            side-by-side comparison.
          </p>
          <p>
            <strong>Direct attribution:</strong> Every case study links directly to the original
            engineering blog post so readers can explore the full write-up at the source.
          </p>
          <p>
            <strong>Publisher opt-out:</strong> If you represent an engineering blog and would like
            your domain excluded or a summary updated/removed, please reach out and we will process
            your request promptly.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <a
            href={`mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent('ArchDiff Attribution / Opt-out Request')}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <Mail className="h-3.5 w-3.5" />
            {siteConfig.contactEmail}
          </a>
          <a
            href={`${siteConfig.communityRepoUrl}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Community Repo
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
