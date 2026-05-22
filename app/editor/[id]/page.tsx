'use client';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { ArrowLeft, Share2, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store';
import { getDocument, updateDocument } from '@/lib/db';
import type { Document } from '@/types';

// SSR disabled — prevents Yjs/Prosemirror from running on the server
const CollaborativeEditor = dynamic(
  () => import('@/components/editor/collaborative-editor').then((mod) => mod.CollaborativeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-cyan-400" />
          <span className="text-sm text-white/40">Loading editor...</span>
        </div>
      </div>
    ),
  }
);

export default function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setCurrentDocument, syncStatus } = useStore();
  const router = useRouter();

  useEffect(() => {
    const loadDoc = async () => {
      try {
        const found = await getDocument(id);
        if (found) {
          setDoc(found);
          setCurrentDocument(found);
        } else {
          setError('Document not found');
        }
      } catch (e) {
        setError('Failed to load document');
      } finally {
        setLoading(false);
      }
    };
    loadDoc();
  }, [id, setCurrentDocument]);

  const handleShare = async () => {
    if (!doc) return;
    const shareId = crypto.randomUUID().slice(0, 8);
    await updateDocument(doc.id, { isShared: true, shareId });
    setDoc({ ...doc, isShared: true, shareId });
    navigator.clipboard.writeText(`${window.location.origin}/shared/${shareId}`);
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-full">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <Loader2 size={24} className="animate-spin text-cyan-400" />
            <span className="text-sm text-white/40">Loading document...</span>
          </motion.div>
        </div>
      </AppShell>
    );
  }

  if (error || !doc) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">{error || 'Document not found'}</h2>
            <p className="text-white/40 mb-4">This document may have been deleted.</p>
            <Button variant="accent" onClick={() => router.push('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full">
        {/* Editor header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06] bg-white/[0.01] flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push('/dashboard')}
              className="p-1.5 hover:bg-white/10 rounded-md text-white/40 hover:text-white transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <span className="text-sm text-white/40 truncate max-w-[200px]">
              {doc.title || 'Untitled'}
            </span>
            {doc.isShared && <Badge variant="info">Shared</Badge>}
          </div>
          <div className="flex items-center gap-2">
            {syncStatus.connectedPeers > 0 && (
              <Badge variant="success">{syncStatus.connectedPeers} online</Badge>
            )}
            <Button variant="ghost" size="sm" onClick={handleShare}>
              <Share2 size={14} /> Share
            </Button>
          </div>
        </div>

        {/* Editor — only mounts client-side after dynamic import */}
        <div className="flex-1 overflow-hidden">
          <CollaborativeEditor document={doc} />
        </div>
      </div>
    </AppShell>
  );
}
