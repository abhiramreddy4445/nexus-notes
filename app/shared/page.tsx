'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Share2, FileText, Copy, ExternalLink, Globe } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store';
import { getAllDocuments, updateDocument } from '@/lib/db';
import { formatDistanceToNow } from 'date-fns';
import type { Document } from '@/types';

export default function SharedPage() {
  const [sharedDocs, setSharedDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const { setCurrentDocument } = useStore();
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const docs = await getAllDocuments();
      setSharedDocs(docs.filter((d) => d.isShared));
      setLoading(false);
    };
    load();
  }, []);

  const handleCopyLink = (shareId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/shared/${shareId}`);
  };

  const handleUnshare = async (doc: Document) => {
    await updateDocument(doc.id, { isShared: false, shareId: null });
    setSharedDocs((prev) => prev.filter((d) => d.id !== doc.id));
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-4xl mx-auto px-6 py-8">
          <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Shared Documents</h1>
            <p className="text-white/40">Documents you&apos;ve shared with others</p>
          </motion.div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <GlassCard key={i} className="p-4">
                  <div className="h-5 bg-white/5 rounded w-1/3 mb-2 animate-pulse" />
                  <div className="h-3 bg-white/5 rounded w-2/3 animate-pulse" />
                </GlassCard>
              ))}
            </div>
          ) : sharedDocs.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <Globe size={48} className="mx-auto text-white/10 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No shared documents</h3>
              <p className="text-white/40">Share a document from the editor to see it here</p>
            </GlassCard>
          ) : (
            <div className="space-y-3">
              {sharedDocs.map((doc, i) => (
                <motion.div
                  key={doc.id}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <GlassCard hover className="p-4">
                    <div className="flex items-center gap-4">
                      <span className="text-2xl">{doc.icon || '📄'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{doc.title || 'Untitled'}</div>
                        <div className="text-xs text-white/30 flex items-center gap-2">
                          <span>Shared {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })}</span>
                          <span className="text-white/10">·</span>
                          <span className="font-mono text-cyan-400/60">/shared/{doc.shareId}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleCopyLink(doc.shareId!)}>
                          <Copy size={14} /> Copy Link
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCurrentDocument(doc);
                            router.push(`/editor/${doc.id}`);
                          }}
                        >
                          <ExternalLink size={14} /> Open
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleUnshare(doc)}>
                          Unshare
                        </Button>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
