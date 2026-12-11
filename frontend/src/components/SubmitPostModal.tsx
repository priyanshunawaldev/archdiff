import { useRef, useState, type FormEvent } from 'react';
import { X, ExternalLink, Mail } from 'lucide-react';
import { siteConfig } from '../config/site';
import { useDialogFocus } from '../hooks/useDialogFocus';

interface SubmitPostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SubmitPostModal({ isOpen, onClose }: SubmitPostModalProps) {
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;

    const title = `[Community Submission] ${trimmedUrl}`;
    const bodyLines = [
      '### Engineering Blog Post URL',
      trimmedUrl,
      '',
      '### Optional Note',
      note.trim() || '_No additional notes provided._',
    ];

    const issueUrl = `${siteConfig.communityRepoUrl}/issues/new?labels=community-submission&title=${encodeURIComponent(title)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
    setUrl('');
    setNote('');
    onClose();
  };

  const mailtoHref = `mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent('ArchDiff Blog Post Submission')}&body=${encodeURIComponent(`Blog Post URL: ${url.trim() || ''}\n\nNote: ${note.trim() || ''}`)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-post-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h2
              id="submit-post-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              Submit an Engineering Post
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Suggest a production architecture post to be reviewed and added.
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="submit-post-url"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Blog Post URL <span className="text-red-500">*</span>
            </label>
            <input
              id="submit-post-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://engineering.company.com/how-we-scaled..."
              className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
            />
          </div>

          <div>
            <label
              htmlFor="submit-post-note"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Optional Note
            </label>
            <textarea
              id="submit-post-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why is this post a great architecture case study?"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <Mail className="h-3.5 w-3.5" />
              No GitHub? Email the URL
            </a>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              Submit via GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
