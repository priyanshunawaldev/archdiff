import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, Moon, Sun, Plus, Search } from 'lucide-react';
import { SubmitPostModal } from './SubmitPostModal';
import { AboutModal } from './AboutModal';
import { CommandPalette } from './CommandPalette';
import { useCommandPalette, useShortcutKeycap } from '../context/CommandPaletteContext';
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
  const { openPalette } = useCommandPalette();
  const shortcutKeycap = useShortcutKeycap();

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
    <div className="relative min-h-screen flex flex-col bg-zinc-50 bg-dot-grid text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors">
      {/* Ambient top-center radial spotlight glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_65%_50%_at_50%_0%,rgba(99,102,241,0.08),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_50%_at_50%_0%,rgba(99,102,241,0.14),transparent_70%)]"
      />

      <header className="sticky top-0 z-30 border-b border-zinc-200/90 dark:border-zinc-800/90 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            <GitCompare className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
            <span>ArchDiff</span>
            <span className="hidden sm:inline-block text-[11px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
              beta
            </span>
          </Link>

          {/* Compact Navbar Search Trigger */}
          <button
            type="button"
            onClick={() => openPalette()}
            aria-label="Open command palette search"
            className="hidden md:flex items-center justify-between gap-3 w-full max-w-xs rounded-lg border border-zinc-200/90 bg-zinc-50/80 px-3 py-1.5 text-xs text-zinc-500 transition-all hover:border-zinc-300 hover:bg-white hover:text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">Search docs, problems, stacks...</span>
            </span>
            <kbd className="shrink-0 rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 shadow-2xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
              {shortcutKeycap}
            </kbd>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openPalette()}
              aria-label="Search"
              className="md:hidden p-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsSubmitOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Submit a Post</span>
              <span className="sm:hidden">Submit</span>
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

      <CommandPalette />

      <SubmitPostModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      <footer className="border-t border-zinc-200/80 dark:border-zinc-800/80 py-6 text-xs text-zinc-500 dark:text-zinc-400">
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
