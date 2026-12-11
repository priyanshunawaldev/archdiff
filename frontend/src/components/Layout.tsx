import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, Moon, Sun, Plus } from 'lucide-react';
import { SubmitPostModal } from './SubmitPostModal';
import { AboutModal } from './AboutModal';
import { siteConfig } from '../config/site';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('archdiff-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      try {
        localStorage.setItem('archdiff-theme', 'dark');
      } catch {
        // Ignore storage write failures
      }
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('archdiff-theme', 'light');
      } catch {
        // Ignore storage write failures
      }
    }
  }, [isDark]);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors">
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/85 dark:bg-zinc-950/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            <GitCompare className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
            <span>ArchDiff</span>
            <span className="hidden sm:inline-block text-xs font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
              beta
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSubmitOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Submit a Post</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle color theme"
              className="p-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>

      <SubmitPostModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-6 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>{siteConfig.name} — {siteConfig.tagline}.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              About &amp; Opt-out / Attribution
            </button>
            <a
              href={`${siteConfig.communityRepoUrl}/discussions`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              Weekly Digest / Discussions
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
