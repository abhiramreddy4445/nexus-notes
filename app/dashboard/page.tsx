'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Plus,
  FileText,
  Clock,
  Search,
  Grid3X3,
  List,
  MoreHorizontal,
  Trash2,
  Share2,
  Edit3,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useStore } from '@/store';
import { createDocument, deleteDocument } from '@/lib/db';
import { formatDistanceToNow } from 'date-fns';

export default function DashboardPage() {
  const { documents, loadDocuments, isLoading, setCurrentDocument } = useStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  useEffect(() => {
    loadDocuments(null);
  }, [loadDocuments]);

  const filteredDocs = documents.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleNewDoc = async () => {
    const doc = await createDocument();
    if (!doc) return;
    setCurrentDocument(doc);
    router.push(`/editor/${doc.id}`);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteDocument(id);
    loadDocuments(null);
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {/* Header */}
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mb-8"
          >
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-white/40">Manage your notes and pages</p>
          </motion.div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <GlassCard className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                  <FileText size={20} className="text-cyan-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{documents.length}</div>
                  <div className="text-xs text-white/40">Total Pages</div>
                </div>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Clock size={20} className="text-purple-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {documents.filter((d) => {
                      const today = new Date().toDateString();
                      return new Date(d.updatedAt).toDateString() === today;
                    }).length}
                  </div>
                  <div className="text-xs text-white/40">Edited Today</div>
                </div>
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <Share2 size={20} className="text-emerald-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{documents.filter((d) => d.isShared).length}</div>
                  <div className="text-xs text-white/40">Shared</div>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Toolbar */}
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <Input
                placeholder="Search pages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-white/40'}`}
              >
                <Grid3X3 size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-white/40'}`}
              >
                <List size={16} />
              </button>
            </div>
            <Button variant="accent" size="sm" onClick={handleNewDoc}>
              <Plus size={16} /> New Page
            </Button>
          </div>

          {/* Documents */}
          {isLoading ? (
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-2'}>
              {[...Array(6)].map((_, i) => (
                <GlassCard key={i} className="p-4">
                  <Skeleton className="h-5 w-2/3 mb-3" />
                  <Skeleton className="h-3 w-full mb-2" />
                  <Skeleton className="h-3 w-4/5" />
                </GlassCard>
              ))}
            </div>
          ) : filteredDocs.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <FileText size={48} className="mx-auto text-white/10 mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? 'No results found' : 'No pages yet'}
              </h3>
              <p className="text-white/40 mb-4">
                {searchQuery ? 'Try a different search term' : 'Create your first page to get started'}
              </p>
              {!searchQuery && (
                <Button variant="accent" onClick={handleNewDoc}>
                  <Plus size={16} /> Create Page
                </Button>
              )}
            </GlassCard>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocs.map((doc, i) => (
                <motion.div
                  key={doc.id}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <GlassCard
                    hover
                    onClick={() => {
                      setCurrentDocument(doc);
                      router.push(`/editor/${doc.id}`);
                    }}
                    className="p-4 group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-2xl">{doc.icon || '📄'}</span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleDelete(doc.id, e)}
                          className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <h3 className="font-semibold mb-1 truncate">{doc.title || 'Untitled'}</h3>
                    <p className="text-xs text-white/30 line-clamp-2 mb-3">
                      {doc.content?.slice(0, 100) || 'Empty page'}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/20">
                        {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })}
                      </span>
                      {doc.isShared && <Badge variant="info">Shared</Badge>}
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredDocs.map((doc, i) => (
                <motion.div
                  key={doc.id}
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <GlassCard
                    hover
                    onClick={() => {
                      setCurrentDocument(doc);
                      router.push(`/editor/${doc.id}`);
                    }}
                    className="p-3 flex items-center gap-3 group"
                  >
                    <span className="text-xl">{doc.icon || '📄'}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{doc.title || 'Untitled'}</div>
                      <div className="text-xs text-white/30 truncate">{doc.content?.slice(0, 80) || 'Empty page'}</div>
                    </div>
                    <span className="text-xs text-white/20 flex-shrink-0">
                      {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })}
                    </span>
                    {doc.isShared && <Badge variant="info">Shared</Badge>}
                    <button
                      onClick={(e) => handleDelete(doc.id, e)}
                      className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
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
