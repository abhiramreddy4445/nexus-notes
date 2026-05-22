'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Plus,
  Search,
  Settings,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  Trash2,
  Share2,
  LayoutDashboard,
  History,
  FolderOpen,
  Sparkles,
} from 'lucide-react';
import { useStore } from '@/store';
import { useAuth } from '@/store/auth';
import { createDocument, deleteDocument, getDocuments, updateDocument } from '@/lib/db';
import { LogOut, User } from 'lucide-react';
import type { Document } from '@/types';

function DocumentTreeItem({ doc, depth = 0 }: { doc: Document; depth?: number }) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<Document[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(doc.title || 'Untitled');
  const router = useRouter();
  const { setCurrentDocument, currentDocument } = useStore();

  const loadChildren = async () => {
    const kids = await getDocuments(doc.id);
    setChildren(kids);
  };

  useEffect(() => {
    loadChildren();
  }, [doc.id]);

  const handleCreateChild = async () => {
    const newDoc = await createDocument(doc.id);
    if (!newDoc) return;
    setExpanded(true);
    setChildren((prev) => [...prev, newDoc]);
    router.push(`/editor/${newDoc.id}`);
  };

  const handleDelete = async () => {
    await deleteDocument(doc.id);
    useStore.getState().loadDocuments();
    if (currentDocument?.id === doc.id) {
      setCurrentDocument(null);
      router.push('/dashboard');
    }
  };

  const handleRename = async () => {
    setIsEditing(false);
    if (title !== doc.title) {
      await updateDocument(doc.id, { title });
      useStore.getState().loadDocuments();
    }
  };

  const isActive = currentDocument?.id === doc.id;

  return (
    <div>
      <motion.div
        className={`group flex items-center gap-1 py-1 px-2 rounded-md text-sm cursor-pointer transition-colors ${
          isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white hover:bg-white/5'
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          setCurrentDocument(doc);
          router.push(`/editor/${doc.id}`);
        }}
      >
        {children.length > 0 || expanded ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className="p-0.5 hover:bg-white/10 rounded"
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        ) : (
          <span className="w-5" />
        )}

        <span className="text-base mr-1.5 flex-shrink-0">{doc.icon || '📄'}</span>

        {isEditing ? (
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            className="flex-1 bg-transparent border-b border-white/30 outline-none text-sm"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 truncate">{doc.title || 'Untitled'}</span>
        )}

        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCreateChild();
            }}
            className="p-0.5 hover:bg-white/10 rounded"
            title="Add sub-page"
          >
            <Plus size={14} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-0.5 hover:bg-white/10 rounded"
          >
            <MoreHorizontal size={14} />
          </button>
        </div>

        {showMenu && (
          <div className="absolute right-2 mt-1 bg-[#1a1a2e] border border-white/10 rounded-lg shadow-xl z-50 py-1 min-w-[160px]">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
                setShowMenu(false);
              }}
              className="w-full px-3 py-1.5 text-left text-sm hover:bg-white/10 flex items-center gap-2"
            >
              <FileText size={14} /> Rename
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(false);
              }}
              className="w-full px-3 py-1.5 text-left text-sm hover:bg-white/10 flex items-center gap-2"
            >
              <Share2 size={14} /> Share
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
                setShowMenu(false);
              }}
              className="w-full px-3 py-1.5 text-left text-sm hover:bg-white/10 text-red-400 flex items-center gap-2"
            >
              <Trash2 size={14} /> Delete
            </button>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {expanded && children.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {children.map((child) => (
              <DocumentTreeItem key={child.id} doc={child} depth={depth + 1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Sidebar() {
  const { documents, loadDocuments, createNewDocument, setCommandPaletteOpen, activeView, setActiveView } = useStore();
  const { user, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    loadDocuments(null);
  }, [loadDocuments]);

  const handleNewDoc = async () => {
    const doc = await createNewDocument(null);
    if (doc) router.push(`/editor/${doc.id}`);
  };

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'shared' as const, label: 'Shared', icon: Share2 },
    { id: 'history' as const, label: 'History', icon: History },
    { id: 'settings' as const, label: 'Settings', icon: Settings },
  ];

  return (
    <div className="h-screen flex flex-col bg-white/[0.02] backdrop-blur-xl border-r border-white/[0.06] w-[280px]">
      {/* Workspace header */}
      <div className="p-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-sm font-bold">
            N
          </div>
          <div className="flex-1">
            <div className="text-sm font-semibold">My Workspace</div>
            <div className="text-xs text-white/40">Local-first notes</div>
          </div>
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="p-1.5 hover:bg-white/10 rounded-md text-white/40 hover:text-white"
          >
            <Search size={16} />
          </button>
        </div>
      </div>

      {/* Quick nav */}
      <div className="px-2 py-2 border-b border-white/[0.06]">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveView(item.id);
              if (item.id === 'dashboard') router.push('/dashboard');
              else if (item.id === 'settings') router.push('/settings');
              else if (item.id === 'shared') router.push('/shared');
              else if (item.id === 'history') router.push('/history');
            }}
            className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors ${
              activeView === item.id ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white hover:bg-white/5'
            }`}
          >
            <item.icon size={16} />
            {item.label}
          </button>
        ))}
      </div>

      {/* Documents */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs font-medium text-white/40 uppercase tracking-wider">Pages</span>
          <button onClick={handleNewDoc} className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-white">
            <Plus size={14} />
          </button>
        </div>

        {documents.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <FolderOpen size={24} className="mx-auto text-white/20 mb-2" />
            <p className="text-xs text-white/30">No pages yet</p>
            <button onClick={handleNewDoc} className="mt-2 text-xs text-cyan-400 hover:text-cyan-300">
              Create your first page
            </button>
          </div>
        ) : (
          documents.map((doc) => <DocumentTreeItem key={doc.id} doc={doc} />)
        )}
      </div>

      {/* Bottom */}
      <div className="p-3 border-t border-white/[0.06] space-y-2">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 text-sm transition-colors"
        >
          <Sparkles size={14} />
          <span>Command palette</span>
          <kbd className="ml-auto text-xs bg-white/10 px-1.5 py-0.5 rounded">⌘K</kbd>
        </button>

        {/* User info + logout */}
        {user && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.03]">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-xs font-bold flex-shrink-0">
              {user.name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-white/80 truncate">{user.name || user.username || 'User'}</div>
              <div className="text-[10px] text-white/30 truncate">{user.email}</div>
            </div>
            <button
              onClick={() => {
                logout();
                router.push('/auth/login');
              }}
              className="p-1.5 rounded hover:bg-white/10 text-white/30 hover:text-red-400 transition-colors"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
