import Dexie, { Table } from 'dexie';
import type { Document, Workspace, VersionHistoryEntry, UserProfile } from '@/types';

export class CrdtNotesDB extends Dexie {
  documents!: Table<Document, string>;
  workspaces!: Table<Workspace, string>;
  versionHistory!: Table<VersionHistoryEntry, string>;
  userProfile!: Table<UserProfile, string>;
  crdtUpdates!: Table<{ id: string; documentId: string; update: Uint8Array; timestamp: number }, string>;

  constructor() {
    super('crdt-notes-db');
    this.version(1).stores({
      documents: 'id, userId, parentId, workspaceId, isDeleted, isShared, shareId, updatedAt, sortOrder',
      workspaces: 'id',
      versionHistory: 'id, documentId, timestamp',
      userProfile: 'id',
      crdtUpdates: 'id, documentId, timestamp',
    });
  }
}

export const db = new CrdtNotesDB();

// ─── Current user tracking ───────────────────────────────────────────────────
let currentUserId: string | null = null;

export function setCurrentUserId(userId: string | null) {
  currentUserId = userId;
}

export function getCurrentUserId(): string | null {
  return currentUserId;
}

// Returns userId or null — never throws
function getUserId(): string | null {
  return currentUserId;
}

// ─── Initialization ──────────────────────────────────────────────────────────

export async function initializeDB() {
  const workspaces = await db.workspaces.toArray();
  if (workspaces.length === 0) {
    await db.workspaces.add({
      id: 'default',
      name: 'My Workspace',
      icon: '🏠',
      createdAt: new Date().toISOString(),
    });
  }
}

// ─── Document CRUD (ALL filtered by userId) ──────────────────────────────────

export async function createDocument(parentId: string | null = null): Promise<Document | null> {
  const userId = getUserId();
  if (!userId) return null;

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const doc: Document = {
    id,
    userId,
    title: '',
    content: '',
    parentId,
    workspaceId: 'default',
    createdAt: now,
    updatedAt: now,
    isDeleted: false,
    isShared: false,
    shareId: null,
    icon: '📄',
    coverImage: null,
    sortOrder: Date.now(),
  };
  await db.documents.add(doc);
  return doc;
}

export async function getDocuments(parentId: string | null = null): Promise<Document[]> {
  const userId = getUserId();
  if (!userId) return [];

  const all = await db.documents.filter((d) => d.userId === userId && !d.isDeleted).toArray();
  return all
    .filter((d) => (parentId === null ? d.parentId === null || d.parentId === undefined : d.parentId === parentId))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getAllDocuments(): Promise<Document[]> {
  const userId = getUserId();
  if (!userId) return [];

  return db.documents.filter((d) => d.userId === userId && !d.isDeleted).toArray();
}

export async function getDocument(id: string): Promise<Document | undefined> {
  const userId = getUserId();
  if (!userId) return undefined;

  const doc = await db.documents.get(id);
  if (doc && doc.userId !== userId && !doc.isShared) return undefined;
  return doc;
}

export async function updateDocument(id: string, changes: Partial<Document>) {
  const userId = getUserId();
  if (!userId) return;

  const doc = await db.documents.get(id);
  if (!doc || doc.userId !== userId) return;
  await db.documents.update(id, { ...changes, updatedAt: new Date().toISOString() });
}

export async function deleteDocument(id: string) {
  const userId = getUserId();
  if (!userId) return;

  const doc = await db.documents.get(id);
  if (!doc || doc.userId !== userId) return;
  await db.documents.update(id, { isDeleted: true, updatedAt: new Date().toISOString() });
  const children = await db.documents.where('parentId').equals(id).toArray();
  for (const child of children) {
    if (child.userId === userId) {
      await deleteDocument(child.id);
    }
  }
}

// ─── Version history ─────────────────────────────────────────────────────────

export async function saveVersion(documentId: string, title: string, content: string) {
  const userId = getUserId();
  if (!userId) return;

  const doc = await db.documents.get(documentId);
  if (!doc || doc.userId !== userId) return;

  await db.versionHistory.add({
    id: crypto.randomUUID(),
    documentId,
    content,
    title,
    timestamp: new Date().toISOString(),
    author: 'You',
  });
}

export async function getVersions(documentId: string): Promise<VersionHistoryEntry[]> {
  const userId = getUserId();
  if (!userId) return [];

  const doc = await db.documents.get(documentId);
  if (!doc || doc.userId !== userId) return [];

  return db.versionHistory
    .where('documentId')
    .equals(documentId)
    .reverse()
    .sortBy('timestamp');
}

// ─── Search ──────────────────────────────────────────────────────────────────

export async function searchDocuments(query: string): Promise<Document[]> {
  const userId = getUserId();
  if (!userId) return [];

  const lower = query.toLowerCase();
  return db.documents
    .filter((d) => d.userId === userId && !d.isDeleted && (d.title.toLowerCase().includes(lower) || d.content.toLowerCase().includes(lower)))
    .toArray();
}

// ─── CRDT updates ────────────────────────────────────────────────────────────

export async function saveCrdtUpdate(documentId: string, update: Uint8Array) {
  const userId = getUserId();
  if (!userId) return;

  const doc = await db.documents.get(documentId);
  if (!doc || doc.userId !== userId) return;

  await db.crdtUpdates.add({
    id: crypto.randomUUID(),
    documentId,
    update,
    timestamp: Date.now(),
  });
}

export async function getCrdtUpdates(documentId: string) {
  const userId = getUserId();
  if (!userId) return [];

  const doc = await db.documents.get(documentId);
  if (!doc || doc.userId !== userId) return [];

  return db.crdtUpdates.where('documentId').equals(documentId).sortBy('timestamp');
}

export async function clearCrdtUpdates(documentId: string) {
  const userId = getUserId();
  if (!userId) return;

  const doc = await db.documents.get(documentId);
  if (!doc || doc.userId !== userId) return;

  await db.crdtUpdates.where('documentId').equals(documentId).delete();
}

// ─── User profile ────────────────────────────────────────────────────────────

export async function getUserProfile(): Promise<UserProfile | null> {
  const userId = getUserId();
  if (!userId) return null;

  const profile = await db.userProfile.get(userId);
  return profile || null;
}

export async function saveUserProfile(profile: Omit<UserProfile, 'id'>) {
  const userId = getUserId();
  if (!userId) return;

  await db.userProfile.put({ ...profile, id: userId });
}

export async function clearUserData(userId: string) {
  const docs = await db.documents.filter((d) => d.userId === userId).toArray();
  for (const doc of docs) {
    await db.versionHistory.where('documentId').equals(doc.id).delete();
    await db.crdtUpdates.where('documentId').equals(doc.id).delete();
  }
  await db.documents.filter((d) => d.userId === userId).delete();
}
