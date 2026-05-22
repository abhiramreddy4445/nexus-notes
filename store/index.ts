import { create } from 'zustand';
import type { Document, SyncStatus } from '@/types';
import {
  createDocument as dbCreateDocument,
  getDocuments,
  getDocument,
  updateDocument as dbUpdateDocument,
  deleteDocument as dbDeleteDocument,
  searchDocuments,
  getAllDocuments,
} from '@/lib/db';

interface AppStore {
  documents: Document[];
  currentDocument: Document | null;
  isLoading: boolean;
  searchQuery: string;
  searchResults: Document[];
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  syncStatus: SyncStatus;
  activeView: 'dashboard' | 'editor' | 'shared' | 'settings' | 'history';

  setDocuments: (docs: Document[]) => void;
  loadDocuments: (parentId?: string | null) => Promise<void>;
  loadAllDocuments: () => Promise<void>;
  setCurrentDocument: (doc: Document | null) => void;
  createNewDocument: (parentId?: string | null) => Promise<Document | null>;
  updateDoc: (id: string, changes: Partial<Document>) => Promise<void>;
  deleteDoc: (id: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  performSearch: (query: string) => Promise<void>;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSyncStatus: (status: Partial<SyncStatus>) => void;
  setActiveView: (view: AppStore['activeView']) => void;
}

export const useStore = create<AppStore>((set, get) => ({
  documents: [],
  currentDocument: null,
  isLoading: false,
  searchQuery: '',
  searchResults: [],
  sidebarOpen: true,
  commandPaletteOpen: false,
  syncStatus: {
    isOnline: true,
    isSyncing: false,
    lastSynced: null,
    pendingChanges: 0,
    connectedPeers: 0,
  },
  activeView: 'dashboard',

  setDocuments: (documents) => set({ documents }),

  loadDocuments: async (parentId = null) => {
    set({ isLoading: true });
    try {
      const docs = await getDocuments(parentId);
      set({ documents: docs });
    } finally {
      set({ isLoading: false });
    }
  },

  loadAllDocuments: async () => {
    set({ isLoading: true });
    try {
      const docs = await getAllDocuments();
      set({ documents: docs });
    } finally {
      set({ isLoading: false });
    }
  },

  setCurrentDocument: (doc) => set({ currentDocument: doc }),

  createNewDocument: async (parentId = null) => {
    const doc = await dbCreateDocument(parentId);
    if (!doc) return null;
    const docs = await getDocuments(parentId);
    set({ documents: docs, currentDocument: doc });
    return doc;
  },

  updateDoc: async (id, changes) => {
    await dbUpdateDocument(id, changes);
    const { documents, currentDocument } = get();
    set({
      documents: documents.map((d) => (d.id === id ? { ...d, ...changes, updatedAt: new Date().toISOString() } : d)),
      currentDocument: currentDocument?.id === id ? { ...currentDocument, ...changes, updatedAt: new Date().toISOString() } : currentDocument,
    });
  },

  deleteDoc: async (id) => {
    await dbDeleteDocument(id);
    const { documents, currentDocument } = get();
    set({
      documents: documents.filter((d) => d.id !== id),
      currentDocument: currentDocument?.id === id ? null : currentDocument,
    });
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  performSearch: async (query) => {
    if (!query.trim()) {
      set({ searchResults: [] });
      return;
    }
    const results = await searchDocuments(query);
    set({ searchResults: results });
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setSyncStatus: (status) => set((s) => ({ syncStatus: { ...s.syncStatus, ...status } })),
  setActiveView: (activeView) => set({ activeView }),
}));
