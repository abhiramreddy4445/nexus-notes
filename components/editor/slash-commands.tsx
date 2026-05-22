'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Code2,
  Minus,
  Image as ImageIcon,
  Table as TableIcon,
  FileText,
  Type,
} from 'lucide-react';

interface SlashCommand {
  id: string;
  label: string;
  description: string;
  icon: any;
  action: (editor: any) => void;
}

const commands: SlashCommand[] = [
  {
    id: 'text',
    label: 'Text',
    description: 'Plain text paragraph',
    icon: Type,
    action: (editor) => editor.chain().focus().clearNodes().run(),
  },
  {
    id: 'h1',
    label: 'Heading 1',
    description: 'Large section heading',
    icon: Heading1,
    action: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'h2',
    label: 'Heading 2',
    description: 'Medium section heading',
    icon: Heading2,
    action: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'h3',
    label: 'Heading 3',
    description: 'Small section heading',
    icon: Heading3,
    action: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'bullet',
    label: 'Bullet List',
    description: 'Unordered list',
    icon: List,
    action: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'numbered',
    label: 'Numbered List',
    description: 'Ordered list',
    icon: ListOrdered,
    action: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'todo',
    label: 'To-do List',
    description: 'Checkboxes',
    icon: ListChecks,
    action: (editor) => editor.chain().focus().toggleTaskList().run(),
  },
  {
    id: 'quote',
    label: 'Quote',
    description: 'Blockquote',
    icon: Quote,
    action: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: 'code',
    label: 'Code Block',
    description: 'Syntax highlighted code',
    icon: Code2,
    action: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: 'divider',
    label: 'Divider',
    description: 'Horizontal rule',
    icon: Minus,
    action: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    id: 'image',
    label: 'Image',
    description: 'Embed an image from URL',
    icon: ImageIcon,
    action: (editor) => {
      const url = window.prompt('Enter image URL:');
      if (url) editor.chain().focus().setImage({ src: url }).run();
    },
  },
  {
    id: 'table',
    label: 'Table',
    description: '3x3 table with header',
    icon: TableIcon,
    action: (editor) => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
];

interface SlashMenuProps {
  editor: any;
  onClose: () => void;
  position: { top: number; left: number };
  query: string;
}

export function SlashMenu({ editor, onClose, position, query }: SlashMenuProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const filtered = commands.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(query.toLowerCase()) ||
      cmd.description.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const el = menuRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > window.innerHeight) {
        el.style.top = `${position.top - rect.height - 8}px`;
      }
    }
  }, [position.top]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          // Delete the "/" and any query text
          deleteSlashCommand(editor);
          filtered[selectedIndex].action(editor);
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    },
    [filtered, selectedIndex, editor, onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (filtered.length === 0) return null;

  return (
    <motion.div
      ref={menuRef}
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.12 }}
      className="fixed z-50 w-72 bg-[#12121a]/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl overflow-hidden"
      style={{ top: position.top, left: position.left }}
    >
      <div className="px-3 py-2 border-b border-white/[0.06]">
        <span className="text-xs text-white/30">Blocks</span>
      </div>
      <div className="max-h-64 overflow-y-auto py-1">
        {filtered.map((cmd, i) => (
          <button
            key={cmd.id}
            onClick={() => {
              deleteSlashCommand(editor);
              cmd.action(editor);
              onClose();
            }}
            onMouseEnter={() => setSelectedIndex(i)}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
              i === selectedIndex ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
              <cmd.icon size={16} />
            </div>
            <div className="flex-1 text-left">
              <div className="font-medium">{cmd.label}</div>
              <div className="text-xs text-white/30">{cmd.description}</div>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

function deleteSlashCommand(editor: any) {
  // Find and delete the "/" character and any typed query
  const { state } = editor;
  const { from } = state.selection;
  const textBefore = state.doc.textBetween(Math.max(0, from - 50), from, '');
  const slashIndex = textBefore.lastIndexOf('/');
  if (slashIndex >= 0) {
    const deleteFrom = from - (textBefore.length - slashIndex);
    editor.chain().deleteRange({ from: deleteFrom, to: from }).run();
  }
}

// Hook to manage slash command state
export function useSlashCommands(editor: any) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      const { state } = editor;
      const { from } = state.selection;
      const textBefore = state.doc.textBetween(Math.max(0, from - 50), from, '\n', '\n');

      // Check if we just typed "/"
      const lastSlash = textBefore.lastIndexOf('/');
      if (lastSlash >= 0) {
        const textAfterSlash = textBefore.slice(lastSlash + 1);
        // Only open if "/" is at start of line or after whitespace, and no spaces in query
        const charBeforeSlash = lastSlash > 0 ? textBefore[lastSlash - 1] : ' ';
        if ((charBeforeSlash === ' ' || charBeforeSlash === '\n' || lastSlash === 0) && !textAfterSlash.includes(' ')) {
          // Get cursor position for menu placement
          const coords = editor.view.coordsAtPos(from);
          setPosition({
            top: coords.bottom + 8,
            left: coords.left,
          });
          setQuery(textAfterSlash);
          setIsOpen(true);
          return;
        }
      }
      setIsOpen(false);
      setQuery('');
    };

    editor.on('update', handleUpdate);
    editor.on('selectionUpdate', handleUpdate);

    return () => {
      editor.off('update', handleUpdate);
      editor.off('selectionUpdate', handleUpdate);
    };
  }, [editor]);

  return { isOpen, position, query, close: () => setIsOpen(false) };
}
