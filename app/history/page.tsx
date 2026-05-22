'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { History, FileText, Clock, RotateCcw, Eye } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { db, getAllDocuments, getVersions } from '@/lib/db';
import { formatDistanceToNow, format } from 'date-fns';
import type { Document, VersionHistoryEntry } from '@/types';

export default function HistoryPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [versions, setVersions] = useState<VersionHistoryEntry[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<VersionHistoryEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const docs = await getAllDocuments();
      setDocuments(docs);
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (selectedDoc) {
      getVersions(selectedDoc.id).then(setVersions);
    }
  }, [selectedDoc]);

  const handleRestore = async (version: VersionHistoryEntry) => {
    if (!selectedDoc) return;
    await db.documents.update(selectedDoc.id, {
      content: version.content,
      title: version.title,
      updatedAt: new Date().toISOString(),
    });
    router.push(`/editor/${selectedDoc.id}`);
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Version History</h1>
            <p className="text-white/40">Browse and restore previous versions of your documents</p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Document list */}
            <div>
              <h3 className="text-sm font-medium text-white/40 mb-3">Documents</h3>
              <div className="space-y-2">
                {documents.map((doc) => (
                  <GlassCard
                    key={doc.id}
                    hover
                    onClick={() => setSelectedDoc(doc)}
                    className={`p-3 ${selectedDoc?.id === doc.id ? 'border-cyan-500/30 bg-cyan-500/5' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{doc.icon || '📄'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{doc.title || 'Untitled'}</div>
                        <div className="text-xs text-white/30">
                          {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>

            {/* Version list */}
            <div className="lg:col-span-2">
              {!selectedDoc ? (
                <GlassCard className="p-12 text-center">
                  <History size={48} className="mx-auto text-white/10 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Select a document</h3>
                  <p className="text-white/40">Choose a document from the left to view its version history</p>
                </GlassCard>
              ) : versions.length === 0 ? (
                <GlassCard className="p-12 text-center">
                  <Clock size={48} className="mx-auto text-white/10 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No versions yet</h3>
                  <p className="text-white/40">Versions are created automatically as you edit</p>
                </GlassCard>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-white/40">
                    Versions for &quot;{selectedDoc.title || 'Untitled'}&quot;
                  </h3>
                  {versions.map((version, i) => (
                    <motion.div
                      key={version.id}
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <GlassCard className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-medium">
                              {format(new Date(version.timestamp), 'MMM d, yyyy h:mm a')}
                            </div>
                            <div className="text-xs text-white/30">
                              {formatDistanceToNow(new Date(version.timestamp), { addSuffix: true })}
                              {' · '}
                              {version.author}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedVersion(selectedVersion?.id === version.id ? null : version)}
                            >
                              <Eye size={14} /> Preview
                            </Button>
                            <Button variant="accent" size="sm" onClick={() => handleRestore(version)}>
                              <RotateCcw size={14} /> Restore
                            </Button>
                          </div>
                        </div>
                        {selectedVersion?.id === version.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            className="mt-4 pt-4 border-t border-white/[0.06]"
                          >
                            <div className="text-xs text-white/30 mb-2">Content preview:</div>
                            <div className="bg-white/5 rounded-lg p-3 text-sm text-white/60 max-h-48 overflow-y-auto whitespace-pre-wrap font-mono text-xs">
                              {version.content?.slice(0, 1000) || 'Empty'}
                            </div>
                          </motion.div>
                        )}
                      </GlassCard>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
