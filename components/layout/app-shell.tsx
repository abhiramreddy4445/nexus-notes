'use client';
import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Sidebar } from '@/components/sidebar/sidebar';
import { CommandPalette } from '@/components/ui/command-palette';
import { SyncStatusBar } from '@/components/ui/sync-status-bar';
import { ToastProvider } from '@/components/ui/toast';
import { useStore } from '@/store';
import { useAuth } from '@/store/auth';
import { useOnline } from '@/hooks/useOnline';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { initializeDB } from '@/lib/db';

function AuthGuard({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, loadSession } = useAuth();
  const router = useRouter();

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a0a0f]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center font-bold text-2xl shadow-lg shadow-cyan-500/20">
            N
          </div>
          <Loader2 size={20} className="animate-spin text-cyan-400" />
          <span className="text-sm text-white/40">Loading...</span>
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

function AppShellInner({ children }: { children: ReactNode }) {
  const { sidebarOpen, commandPaletteOpen, setSyncStatus, setCommandPaletteOpen } = useStore();
  const isOnline = useOnline();

  useKeyboardShortcuts();

  useEffect(() => {
    initializeDB();
  }, []);

  useEffect(() => {
    setSyncStatus({ isOnline });
  }, [isOnline, setSyncStatus]);

  return (
    <div className="flex h-screen bg-[#0a0a0f] text-white overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
      </div>

      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="flex-shrink-0 overflow-hidden"
          >
            <Sidebar />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <SyncStatusBar />
        <main className="flex-1 overflow-hidden">
          {children}
        </main>
      </div>

      {/* Command palette */}
      <AnimatePresence>
        {commandPaletteOpen && (
          <CommandPalette onClose={() => setCommandPaletteOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthGuard>
        <AppShellInner>{children}</AppShellInner>
      </AuthGuard>
    </ToastProvider>
  );
}
