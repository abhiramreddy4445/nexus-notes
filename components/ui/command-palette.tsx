'use client';
import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Search,
  FileText,
  Plus,
  Settings,
  LayoutDashboard,
  Share2,
  History,
} from 'lucide-react';
import { useStore } from '@/store';
import { searchDocuments, createDocument } from '@/lib/db';
import { usePlatform, formatShortcut } from '@/hooks/usePlatform';
import type { Document } from '@/types';

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Document[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { setCurrentDocument, setActiveView } = useStore();
  const platform = usePlatform();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
    const search = async () => {
      if (!query.trim()) {
        setResults([]);
        return;
      }
      const docs = await searchDocuments(query);
      setResults(docs);
    };
    const timer = setTimeout(search, 150);
    return () => clearTimeout(timer);
  }, [query]);

  const commands = [
    {
      id: 'new-page',
      label: 'New Page',
      icon: Plus,
      shortcut: formatShortcut(['mod', 'shift', 'N'], platform),
      action: async () => {
        const doc = await createDocument();
        if (!doc) return;
        setCurrentDocument(doc);
        router.push(`/editor/${doc.id}`);
        onClose();
      },
    },
    {
      id: 'dashboard',
      label: 'Go to Dashboard',
      icon: LayoutDashboard,
      shortcut: null,
      action: () => {
        setActiveView('dashboard');
        router.push('/dashboard');
        onClose();
      },
    },
    {
      id: 'shared',
      label: 'Shared Documents',
      icon: Share2,
      shortcut: null,
      action: () => {
        setActiveView('shared');
        router.push('/shared');
        onClose();
      },
    },
    {
      id: 'history',
      label: 'Version History',
      icon: History,
      shortcut: null,
      action: () => {
        setActiveView('history');
        router.push('/history');
        onClose();
      },
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      shortcut: null,
      action: () => {
        setActiveView('settings');
        router.push('/settings');
        onClose();
      },
    },
  ];

  const activeList = query ? results : commands;
  const activeLength = activeList.length;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, activeLength - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (query && results[selectedIndex]) {
        // Open the search result
        setCurrentDocument(results[selectedIndex]);
        router.push(`/editor/${results[selectedIndex].id}`);
        onClose();
      } else if (!query && commands[selectedIndex]) {
        commands[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -20 }}
        transition={{ duration: 0.15 }}
        className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-lg z-50"
      >
        <div className="bg-[#12121a]/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]">
            <Search size={18} className="text-white/30" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search pages or type a command..."
              className="flex-1 bg-transparent text-white placeholder:text-white/30 outline-none text-sm"
            />
            <kbd className="text-xs text-white/30 bg-white/10 px-1.5 py-0.5 rounded">ESC</kbd>
          </div>

          <div className="max-h-80 overflow-y-auto py-2">
            {/* When typing — show search results + matching commands */}
            {query ? (
              <>
                {results.length > 0 && (
                  <div className="px-4 py-1">
                    <div className="text-xs text-white/30 px-2 py-1">Pages</div>
                    {results.map((doc, i) => (
                      <button
                        key={doc.id}
                        onClick={() => {
                          setCurrentDocument(doc);
                          router.push(`/editor/${doc.id}`);
                          onClose();
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                          i === selectedIndex ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5'
                        }`}
                      >
                        <FileText size={16} />
                        <div className="flex-1 text-left">
                          <div>{doc.title || 'Untitled'}</div>
                          {doc.content && (
                            <div className="text-xs text-white/30 truncate">{doc.content.slice(0, 60)}</div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {results.length === 0 && (
                  <div className="px-4 py-8 text-center text-white/30 text-sm">
                    No pages found for &quot;{query}&quot;
                  </div>
                )}
              </>
            ) : (
              /* When empty — show quick commands */
              <div className="px-4 py-2">
                <div className="text-xs text-white/30 px-2 py-1 mb-1">Quick Commands</div>
                {commands.map((cmd, i) => (
                  <button
                    key={cmd.id}
                    onClick={cmd.action}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      i === selectedIndex ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5'
                    }`}
                  >
                    <cmd.icon size={16} />
                    <span className="flex-1 text-left">{cmd.label}</span>
                    {cmd.shortcut && (
                      <kbd className="text-xs text-white/30 bg-white/10 px-1.5 py-0.5 rounded">{cmd.shortcut}</kbd>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}
