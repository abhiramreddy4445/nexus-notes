export interface Document {
  id: string;
  userId: string;
  title: string;
  content: string;
  parentId: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
  isShared: boolean;
  shareId: string | null;
  icon: string;
  coverImage: string | null;
  sortOrder: number;
}

export interface Workspace {
  id: string;
  name: string;
  icon: string;
  createdAt: string;
}

export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSynced: string | null;
  pendingChanges: number;
  connectedPeers: number;
}

export interface VersionHistoryEntry {
  id: string;
  documentId: string;
  content: string;
  title: string;
  timestamp: string;
  author: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  color: string;
}

export interface SearchResult {
  document: Document;
  matchSnippet: string;
  matchField: 'title' | 'content';
}

export interface CommandPaletteItem {
  id: string;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  action: () => void;
  category: string;
}
