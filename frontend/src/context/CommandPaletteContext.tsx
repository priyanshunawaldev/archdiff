import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface CommandPaletteContextValue {
  isOpen: boolean;
  openPalette: (initialQuery?: string) => void;
  closePalette: () => void;
  initialQuery: string;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue>({
  isOpen: false,
  openPalette: () => {},
  closePalette: () => {},
  initialQuery: '',
});

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');

  const openPalette = useCallback((query = '') => {
    setInitialQuery(query);
    setIsOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
    setInitialQuery('');
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        if (!isOpen && document.querySelector('[role="dialog"][aria-modal="true"]')) {
          return;
        }
        setIsOpen((prev) => {
          if (prev) {
            setInitialQuery('');
            return false;
          }
          return true;
        });
        return;
      }

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isTyping =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target?.isContentEditable;
        if (!isTyping && !isOpen) {
          e.preventDefault();
          setIsOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen]);

  return (
    <CommandPaletteContext.Provider value={{ isOpen, openPalette, closePalette, initialQuery }}>
      {children}
    </CommandPaletteContext.Provider>
  );
}

export function useCommandPalette() {
  return useContext(CommandPaletteContext);
}

export function useShortcutKeycap(): string {
  if (typeof navigator !== 'undefined') {
    const isMac = /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
    return isMac ? '⌘K' : 'Ctrl K';
  }
  return 'Ctrl K';
}
