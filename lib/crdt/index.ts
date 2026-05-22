import * as Y from 'yjs';

const yDocs = new Map<string, Y.Doc>();

export function getYDoc(documentId: string): Y.Doc {
  if (!yDocs.has(documentId)) {
    const ydoc = new Y.Doc();
    yDocs.set(documentId, ydoc);
  }
  return yDocs.get(documentId)!;
}

export function destroyYDoc(documentId: string) {
  const ydoc = yDocs.get(documentId);
  if (ydoc) {
    ydoc.destroy();
    yDocs.delete(documentId);
  }
}

export function getYText(ydoc: Y.Doc, name: string = 'content'): Y.Text {
  return ydoc.getText(name);
}

export function encodeStateAsUpdate(ydoc: Y.Doc): Uint8Array {
  return Y.encodeStateAsUpdate(ydoc);
}

export function applyUpdate(ydoc: Y.Doc, update: Uint8Array) {
  Y.applyUpdate(ydoc, update);
}

export function mergeUpdates(updates: Uint8Array[]): Uint8Array {
  return Y.mergeUpdates(updates);
}
