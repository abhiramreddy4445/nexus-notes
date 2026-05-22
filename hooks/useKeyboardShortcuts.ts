'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store';
import { useToast } from '@/components/ui/toast';
import { createDocument } from '@/lib/db';
import { formatShortcut, usePlatform } from './usePlatform';

export function useKeyboardShortcuts() {
  const {
    toggleSidebar,
    toggleCommandPalette,
    setCurrentDocument,
    commandPaletteOpen,
  } = useStore();
  const router = useRouter();
  const { toast } = useToast();
  const platform = usePlatform();
  const handlerRef = useRef<((e: KeyboardEvent) => void) | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      // Ctrl+K / Cmd+K — Command palette
      if (e.key === 'k') {
        e.preventDefault();
        toggleCommandPalette();
        toast(
          commandPaletteOpen ? 'Command palette closed' : 'Command palette opened',
          'info'
        );
        return;
      }

      // Ctrl+\ / Cmd+\ — Toggle sidebar
      if (e.key === '\\') {
        e.preventDefault();
        toggleSidebar();
        toast('Sidebar toggled', 'info');
        return;
      }

      // Ctrl+Shift+N / Cmd+Shift+N — New page
      if (e.shiftKey && (e.key === 'N' || e.key === 'n')) {
        e.preventDefault();
        createDocument().then((doc) => {
          if (!doc) return;
          setCurrentDocument(doc);
          router.push(`/editor/${doc.id}`);
          toast('New page created', 'success');
        });
        return;
      }

      // Ctrl+S / Cmd+S — Save (prevent browser save dialog)
      if (e.key === 's') {
        e.preventDefault();
        toast('Document saved', 'success');
        return;
      }

      // Ctrl+Z / Cmd+Z — Undo (let browser/editor handle, just show toast)
      // Don't preventDefault — TipTap handles this
      // Ctrl+Shift+Z / Cmd+Shift+Z — Redo
      // Same — let TipTap handle
    };

    handlerRef.current = handler;
    window.addEventListener('keydown', handler);
    return () => {
      if (handlerRef.current) {
        window.removeEventListener('keydown', handlerRef.current);
        handlerRef.current = null;
      }
    };
  }, [toggleSidebar, toggleCommandPalette, setCurrentDocument, router, toast, commandPaletteOpen, platform]);

  return { platform };
}

// Export shortcut definitions for display in UI
export const SHORTCUTS = [
  { keys: ['mod', 'K'], action: 'Open command palette', category: 'Navigation' },
  { keys: ['mod', '\\'], action: 'Toggle sidebar', category: 'Navigation' },
  { keys: ['mod', 'shift', 'N'], action: 'New page', category: 'Pages' },
  { keys: ['mod', 'S'], action: 'Save document', category: 'Editor' },
  { keys: ['mod', 'Z'], action: 'Undo', category: 'Editor' },
  { keys: ['mod', 'shift', 'Z'], action: 'Redo', category: 'Editor' },
  { keys: ['mod', 'B'], action: 'Bold', category: 'Formatting' },
  { keys: ['mod', 'I'], action: 'Italic', category: 'Formatting' },
  { keys: ['mod', 'U'], action: 'Underline', category: 'Formatting' },
  { keys: ['mod', 'E'], action: 'Inline code', category: 'Formatting' },
  { keys: ['mod', 'shift', 'H'], action: 'Highlight', category: 'Formatting' },
] as const;
