'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Highlight from '@tiptap/extension-highlight';
import Underline from '@tiptap/extension-underline';
import Typography from '@tiptap/extension-typography';
import TextAlign from '@tiptap/extension-text-align';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { motion } from 'framer-motion';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Link as LinkIcon,
  Image as ImageIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Minus,
  Undo,
  Redo,
  Table as TableIcon,
  Code2,
  Highlighter,
  Loader2,
} from 'lucide-react';
import { useStore } from '@/store';
import { saveVersion, db } from '@/lib/db';
import { SlashMenu, useSlashCommands } from './slash-commands';
import { AnimatePresence } from 'framer-motion';
import type { Document as NoteDoc, UserProfile } from '@/types';

const lowlight = createLowlight(common);
const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];

function ToolbarButton({
  icon: Icon,
  label,
  isActive,
  onClick,
}: {
  icon: any;
  label: string;
  isActive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`p-1.5 rounded-md transition-colors ${
        isActive ? 'bg-white/15 text-white' : 'text-white/40 hover:text-white hover:bg-white/10'
      }`}
    >
      <Icon size={16} />
    </button>
  );
}

function EditorToolbar({ editor }: { editor: any }) {
  const addImage = () => {
    const url = window.prompt('Enter image URL:');
    if (url) editor.chain().focus().setImage({ src: url }).run();
  };

  const addLink = () => {
    const url = window.prompt('Enter URL:');
    if (url) editor.chain().focus().setLink({ href: url }).run();
  };

  const addTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const inTable = editor.isActive('table');

  return (
    <div className="flex items-center gap-0.5 px-4 py-2 border-b border-white/[0.06] bg-white/[0.01] backdrop-blur-sm overflow-x-auto flex-shrink-0">
      <ToolbarButton icon={Undo} label="Undo" onClick={() => editor.chain().focus().undo().run()} />
      <ToolbarButton icon={Redo} label="Redo" onClick={() => editor.chain().focus().redo().run()} />
      <div className="w-px h-5 bg-white/10 mx-1" />
      <ToolbarButton icon={Heading1} label="Heading 1" isActive={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} />
      <ToolbarButton icon={Heading2} label="Heading 2" isActive={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
      <ToolbarButton icon={Heading3} label="Heading 3" isActive={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
      <div className="w-px h-5 bg-white/10 mx-1" />
      <ToolbarButton icon={Bold} label="Bold" isActive={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} />
      <ToolbarButton icon={Italic} label="Italic" isActive={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} />
      <ToolbarButton icon={UnderlineIcon} label="Underline" isActive={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} />
      <ToolbarButton icon={Strikethrough} label="Strikethrough" isActive={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} />
      <ToolbarButton icon={Code} label="Inline Code" isActive={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} />
      <ToolbarButton icon={Highlighter} label="Highlight" isActive={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()} />
      <div className="w-px h-5 bg-white/10 mx-1" />
      <ToolbarButton icon={List} label="Bullet List" isActive={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} />
      <ToolbarButton icon={ListOrdered} label="Ordered List" isActive={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
      <ToolbarButton icon={ListChecks} label="Task List" isActive={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()} />
      <ToolbarButton icon={Quote} label="Blockquote" isActive={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
      <ToolbarButton icon={Code2} label="Code Block" isActive={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()} />
      <div className="w-px h-5 bg-white/10 mx-1" />
      <ToolbarButton icon={LinkIcon} label="Link" onClick={addLink} />
      <ToolbarButton icon={ImageIcon} label="Image" onClick={addImage} />
      <ToolbarButton icon={TableIcon} label="Table" isActive={inTable} onClick={addTable} />

      {/* Table actions — only show when cursor is inside a table */}
      {inTable && (
        <>
          <div className="w-px h-5 bg-cyan-500/30 mx-1" />
          <button
            onClick={() => editor.chain().focus().addColumnBefore().run()}
            className="px-2 py-1 text-xs text-cyan-400 hover:bg-cyan-500/10 rounded transition-colors"
            title="Add column before"
          >
            +Col←
          </button>
          <button
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="px-2 py-1 text-xs text-cyan-400 hover:bg-cyan-500/10 rounded transition-colors"
            title="Add column after"
          >
            +Col→
          </button>
          <button
            onClick={() => editor.chain().focus().addRowBefore().run()}
            className="px-2 py-1 text-xs text-cyan-400 hover:bg-cyan-500/10 rounded transition-colors"
            title="Add row above"
          >
            +Row↑
          </button>
          <button
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="px-2 py-1 text-xs text-cyan-400 hover:bg-cyan-500/10 rounded transition-colors"
            title="Add row below"
          >
            +Row↓
          </button>
          <button
            onClick={() => editor.chain().focus().deleteColumn().run()}
            className="px-2 py-1 text-xs text-amber-400 hover:bg-amber-500/10 rounded transition-colors"
            title="Delete column"
          >
            -Col
          </button>
          <button
            onClick={() => editor.chain().focus().deleteRow().run()}
            className="px-2 py-1 text-xs text-amber-400 hover:bg-amber-500/10 rounded transition-colors"
            title="Delete row"
          >
            -Row
          </button>
          <button
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded transition-colors font-medium"
            title="Delete entire table"
          >
            ✕ Table
          </button>
        </>
      )}

      <div className="w-px h-5 bg-white/10 mx-1" />
      <ToolbarButton icon={AlignLeft} label="Align Left" isActive={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} />
      <ToolbarButton icon={AlignCenter} label="Align Center" isActive={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} />
      <ToolbarButton icon={AlignRight} label="Align Right" isActive={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} />
      <div className="w-px h-5 bg-white/10 mx-1" />
      <ToolbarButton icon={Minus} label="Horizontal Rule" onClick={() => editor.chain().focus().setHorizontalRule().run()} />
    </div>
  );
}

// Inner editor — only rendered after Y.Doc + provider are fully ready
function TiptapEditor({
  ydoc,
  provider,
  documentId,
  initialTitle,
}: {
  ydoc: Y.Doc;
  provider: WebsocketProvider | null;
  documentId: string;
  initialTitle: string;
}) {
  const { updateDoc } = useStore();
  const [title, setTitle] = useState(initialTitle);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const versionTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastVersionRef = useRef<number>(Date.now());

  // Load user profile for cursor color/name
  useEffect(() => {
    db.userProfile.toArray().then((profiles) => {
      if (profiles.length > 0) setProfile(profiles[0]);
    });
  }, []);

  const extensions: any[] = [
    StarterKit.configure({ codeBlock: false, undoRedo: false }),
    Collaboration.configure({ document: ydoc, field: 'document' }),
    Placeholder.configure({
      placeholder: ({ node }) => {
        if (node.type.name === 'heading') return 'Heading';
        return "Type '/' for commands, or start writing...";
      },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Link.configure({ openOnClick: false }),
    Image,
    Highlight.configure({ multicolor: true }),
    Underline,
    Typography,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Table.configure({ resizable: true }),
    TableRow,
    TableCell,
    TableHeader,
    CodeBlockLowlight.configure({ lowlight }),
  ];

  // Only add CollaborationCursor when provider is connected
  if (provider) {
    extensions.push(
      CollaborationCursor.configure({
        provider: provider as any,
        user: {
          name: profile?.name || 'You',
          color: profile?.color || COLORS[0],
        },
      })
    );
  }

  const editor = useEditor(
    {
      extensions,
      editorProps: {
        attributes: {
          class: 'prose prose-invert prose-sm sm:prose-base lg:prose-lg xl:prose-xl focus:outline-none max-w-[720px] mx-auto px-4 py-8 min-h-[calc(100vh-180px)]',
        },
      },
      onUpdate: ({ editor }) => {
        // Save content to IndexedDB
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          const content = editor.getText();
          updateDoc(documentId, { content });
        }, 500);

        // Auto-save version every 30 seconds
        const now = Date.now();
        if (now - lastVersionRef.current > 30000) {
          lastVersionRef.current = now;
          saveVersion(documentId, title, editor.getText());
        }
      },
    },
    [provider]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (versionTimerRef.current) clearTimeout(versionTimerRef.current);
      // Save final version on unmount
      if (editor) {
        const content = editor.getText();
        if (content.trim()) {
          saveVersion(documentId, title, content);
        }
      }
    };
  }, [editor, documentId, title]);

  const handleTitleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newTitle = e.target.value;
      setTitle(newTitle);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        updateDoc(documentId, { title: newTitle });
      }, 300);
    },
    [documentId, updateDoc]
  );

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      editor?.commands.focus('start');
    }
  };

  const { isOpen: slashOpen, position: slashPos, query: slashQuery, close: slashClose } = useSlashCommands(editor);

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 size={24} className="animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <EditorToolbar editor={editor} />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[720px] mx-auto px-4 pt-8 pb-16">
          <div className="mb-6">
            <input
              ref={titleRef}
              value={title}
              onChange={handleTitleChange}
              onKeyDown={handleTitleKeyDown}
              placeholder="Untitled"
              className="w-full bg-transparent text-4xl font-bold text-white placeholder:text-white/20 outline-none border-none"
            />
          </div>
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Slash command menu */}
      <AnimatePresence>
        {slashOpen && (
          <SlashMenu
            editor={editor}
            onClose={slashClose}
            position={slashPos}
            query={slashQuery}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Outer component: manages Yjs lifecycle, waits for readiness, then mounts TiptapEditor
export function CollaborativeEditor({ document }: { document: NoteDoc }) {
  const { updateDoc, setSyncStatus } = useStore();
  const ydocRef = useRef<Y.Doc | null>(null);
  const idbRef = useRef<IndexeddbPersistence | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [provider, setProvider] = useState<WebsocketProvider | null>(null);
  const profileRef = useRef<UserProfile | null>(null);

  // Load profile once
  useEffect(() => {
    db.userProfile.toArray().then((profiles) => {
      if (profiles.length > 0) profileRef.current = profiles[0];
    });
  }, []);

  useEffect(() => {
    // 1. Create Y.Doc
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;

    // 2. IndexedDB persistence — loads offline content
    const idb = new IndexeddbPersistence(`crdt-doc-${document.id}`, ydoc);
    idbRef.current = idb;

    let idbSynced = false;
    let wsSynced = false;

    const checkReady = () => {
      // Ready once IndexedDB has loaded (WS is optional — works offline)
      if (idbSynced && !isReady) {
        setIsReady(true);
      }
    };

    idb.on('synced', () => {
      idbSynced = true;
      checkReady();
    });

    // 3. Content is saved from TiptapEditor via editor.getText() —
    //    do NOT call ydoc.getText() here as it conflicts with
    //    Collaboration's internal getXmlFragment() on the same key.

    // 4. WebSocket provider — connect for real-time sync
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000';
    let wsProvider: WebsocketProvider | null = null;

    try {
      wsProvider = new WebsocketProvider(wsUrl, document.id, ydoc, {
        connect: true,
        maxBackoffTime: 10000,
      });
      providerRef.current = wsProvider;

      wsProvider.on('status', ({ status }: { status: string }) => {
        const online = status === 'connected';
        setSyncStatus({ isOnline: online });
        if (online) {
          setProvider(wsProvider);
        }
      });

      wsProvider.on('sync', (synced: boolean) => {
        wsSynced = synced;
        setSyncStatus({ isSyncing: !synced });
        if (synced) {
          setProvider(wsProvider);
          if (!isReady) setIsReady(true);
        }
      });

      const p = profileRef.current;
      wsProvider.awareness.setLocalStateField('user', {
        name: p?.name || 'You',
        color: p?.color || COLORS[0],
        colorLight: (p?.color || COLORS[0]) + '33',
      });

      wsProvider.awareness.on('change', () => {
        const states = wsProvider!.awareness.getStates();
        setSyncStatus({ connectedPeers: states.size - 1 });
      });
    } catch (e) {
      // WebSocket connection failed — that's fine, we work offline
      console.warn('WebSocket connection failed, working offline:', e);
    }

    // Safety: if IndexedDB doesn't fire synced within 1s, proceed anyway
    const idbTimeout = setTimeout(() => {
      if (!idbSynced) {
        idbSynced = true;
        checkReady();
      }
    }, 1000);

    return () => {
      clearTimeout(idbTimeout);
      wsProvider?.destroy();
      idb.destroy();
      ydoc.destroy();
      ydocRef.current = null;
      idbRef.current = null;
      providerRef.current = null;
    };
  }, [document.id]);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center h-full">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-3"
        >
          <Loader2 size={24} className="animate-spin text-cyan-400" />
          <span className="text-sm text-white/40">Preparing editor...</span>
        </motion.div>
      </div>
    );
  }

  const ydoc = ydocRef.current;
  if (!ydoc) return null;

  return (
    <TiptapEditor
      ydoc={ydoc}
      provider={provider}
      documentId={document.id}
      initialTitle={document.title || ''}
    />
  );
}
