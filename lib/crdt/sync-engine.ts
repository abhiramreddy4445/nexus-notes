import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { getYDoc, destroyYDoc } from './index';

export interface SyncEngineOptions {
  documentId: string;
  serverUrl?: string;
  onUpdate?: (ydoc: Y.Doc) => void;
  onSync?: (synced: boolean) => void;
  onPeers?: (count: number) => void;
  onOnline?: (online: boolean) => void;
}

export class SyncEngine {
  private ydoc: Y.Doc;
  private wsProvider: WebsocketProvider | null = null;
  private idbProvider: IndexeddbPersistence | null = null;
  private documentId: string;
  private options: SyncEngineOptions;
  private _isOnline = false;
  private _isSynced = false;
  private _connectedPeers = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor(options: SyncEngineOptions) {
    this.documentId = options.documentId;
    this.options = options;
    this.ydoc = getYDoc(options.documentId);
    this.init();
  }

  private init() {
    this.idbProvider = new IndexeddbPersistence(`crdt-doc-${this.documentId}`, this.ydoc);
    this.idbProvider.on('synced', () => {
      this.options.onSync?.(true);
    });

    this.ydoc.on('update', () => {
      this.options.onUpdate?.(this.ydoc);
    });

    this.connectWebSocket();
  }

  private connectWebSocket() {
    if (this.destroyed) return;

    const serverUrl = this.options.serverUrl || 'ws://localhost:4000';
    try {
      this.wsProvider = new WebsocketProvider(serverUrl, this.documentId, this.ydoc, {
        connect: true,
        maxBackoffTime: 10000,
      });

      this.wsProvider.on('status', ({ status }: { status: string }) => {
        const online = status === 'connected';
        this._isOnline = online;
        this.options.onOnline?.(online);
      });

      this.wsProvider.on('sync', (synced: boolean) => {
        this._isSynced = synced;
        this.options.onSync?.(synced);
      });

      this.wsProvider.awareness.setLocalStateField('user', {
        name: 'You',
        color: '#4ECDC4',
        colorLight: '#4ECDC433',
      });

      this.wsProvider.awareness.on('change', () => {
        const states = this.wsProvider!.awareness.getStates();
        this._connectedPeers = states.size - 1;
        this.options.onPeers?.(this._connectedPeers);
      });
    } catch (e) {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.destroyed || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connectWebSocket();
    }, 5000);
  }

  get isOnline() { return this._isOnline; }
  get isSynced() { return this._isSynced; }
  get connectedPeers() { return this._connectedPeers; }
  get doc() { return this.ydoc; }
  get provider() { return this.wsProvider; }

  disconnect() {
    this.wsProvider?.disconnect();
    this._isOnline = false;
    this._connectedPeers = 0;
    this.options.onOnline?.(false);
    this.options.onPeers?.(0);
  }

  reconnect() {
    this.wsProvider?.connect();
  }

  destroy() {
    this.destroyed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.wsProvider?.destroy();
    this.idbProvider?.destroy();
    destroyYDoc(this.documentId);
  }
}
