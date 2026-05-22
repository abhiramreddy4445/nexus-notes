'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Wifi, WifiOff, Cloud, CloudOff, Users, Loader2, PanelLeft } from 'lucide-react';
import { useStore } from '@/store';

export function SyncStatusBar() {
  const { syncStatus, toggleSidebar, sidebarOpen } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="h-10 flex items-center justify-between px-4 border-b border-white/[0.06] bg-white/[0.01] backdrop-blur-sm flex-shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-1.5 hover:bg-white/10 rounded-md text-white/40 hover:text-white transition-colors"
          title="Toggle sidebar (⌘\\)"
        >
          <PanelLeft size={16} className={`transition-transform ${!sidebarOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className="flex items-center gap-3">
        {/* Connection status — renders neutral placeholder until mounted */}
        <div className="flex items-center gap-1.5">
          {!mounted ? (
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded bg-white/10" />
              <div className="w-10 h-3 rounded bg-white/10" />
            </div>
          ) : syncStatus.isOnline ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1.5"
            >
              <Wifi size={14} className="text-emerald-400" />
              <span className="text-xs text-emerald-400">Online</span>
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1.5"
            >
              <WifiOff size={14} className="text-amber-400" />
              <span className="text-xs text-amber-400">Offline</span>
            </motion.div>
          )}
        </div>

        {/* Sync status */}
        {mounted && syncStatus.isSyncing && (
          <div className="flex items-center gap-1.5">
            <Loader2 size={14} className="text-cyan-400 animate-spin" />
            <span className="text-xs text-cyan-400">Syncing...</span>
          </div>
        )}

        {/* Pending changes */}
        {mounted && syncStatus.pendingChanges > 0 && (
          <div className="flex items-center gap-1.5">
            <CloudOff size={14} className="text-white/40" />
            <span className="text-xs text-white/40">{syncStatus.pendingChanges} pending</span>
          </div>
        )}

        {/* Connected peers */}
        {mounted && syncStatus.connectedPeers > 0 && (
          <div className="flex items-center gap-1.5">
            <Users size={14} className="text-purple-400" />
            <span className="text-xs text-purple-400">{syncStatus.connectedPeers} editing</span>
          </div>
        )}

        {/* Last synced */}
        {mounted && syncStatus.lastSynced && (
          <span className="text-xs text-white/20">
            Synced {new Date(syncStatus.lastSynced).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}
