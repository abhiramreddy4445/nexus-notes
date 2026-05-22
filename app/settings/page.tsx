'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Palette, Database, Wifi, Shield, Bell, Download, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { GlassCard } from '@/components/ui/glass-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { db, getUserProfile, saveUserProfile } from '@/lib/db';
import { useAuth } from '@/store/auth';
import { usePlatform, formatShortcut } from '@/hooks/usePlatform';
import { SHORTCUTS } from '@/hooks/useKeyboardShortcuts';
import type { UserProfile } from '@/types';

export default function SettingsPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dbSize, setDbSize] = useState<string>('Calculating...');
  const platform = usePlatform();

  useEffect(() => {
    const load = async () => {
      const existing = await getUserProfile();
      if (existing) {
        setProfile(existing);
      } else {
        // Create default profile
        const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
        setProfile({
          id: '',
          name: user?.name || '',
          email: user?.username || '',
          avatar: '',
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }

      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        const mb = ((est.usage || 0) / 1024 / 1024).toFixed(2);
        setDbSize(`${mb} MB`);
      }
    };
    load();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!profile) return;
    await saveUserProfile({ name: profile.name, email: profile.email, avatar: profile.avatar, color: profile.color });
  };

  const handleExportData = async () => {
    const docs = await db.documents.toArray();
    const blob = new Blob([JSON.stringify(docs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-notes-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearData = async () => {
    if (confirm('Are you sure? This will delete all local data.')) {
      await db.delete();
      window.location.reload();
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8">
          <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Settings</h1>
            <p className="text-white/40">Manage your profile and preferences</p>
          </motion.div>

          <div className="space-y-6">
            {/* Profile */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <User size={20} className="text-cyan-400" />
                <h2 className="text-lg font-semibold">Profile</h2>
              </div>
              {profile && (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-white/40 mb-1 block">Username</label>
                    <div className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white/60">
                      @{user?.username || 'unknown'}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-white/40 mb-1 block">Email</label>
                    <div className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white/60">
                      {user?.email || 'unknown'}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-white/40 mb-1 block">Display Name</label>
                    <Input
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-white/40 mb-1 block">Cursor Color</label>
                    <div className="flex gap-2">
                      {['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'].map((color) => (
                        <button
                          key={color}
                          onClick={() => setProfile({ ...profile, color })}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${
                            profile.color === color ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <Button variant="accent" onClick={handleSaveProfile}>Save Profile</Button>
                </div>
              )}
            </GlassCard>

            {/* Storage */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <Database size={20} className="text-purple-400" />
                <h2 className="text-lg font-semibold">Storage</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">Local Storage Used</div>
                    <div className="text-xs text-white/30">IndexedDB database size</div>
                  </div>
                  <Badge variant="info">{dbSize}</Badge>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleExportData}>
                    <Download size={14} /> Export Data
                  </Button>
                  <Button variant="destructive" onClick={handleClearData}>
                    <Trash2 size={14} /> Clear All Data
                  </Button>
                </div>
              </div>
            </GlassCard>

            {/* Sync */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <Wifi size={20} className="text-emerald-400" />
                <h2 className="text-lg font-semibold">Sync</h2>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">WebSocket Server</div>
                    <div className="text-xs text-white/30">ws://localhost:4000</div>
                  </div>
                  <Badge variant="success">Connected</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">Auto-sync</div>
                    <div className="text-xs text-white/30">Sync changes automatically when online</div>
                  </div>
                  <Badge variant="success">Enabled</Badge>
                </div>
              </div>
            </GlassCard>

            {/* Keyboard shortcuts */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <Palette size={20} className="text-amber-400" />
                <h2 className="text-lg font-semibold">Keyboard Shortcuts</h2>
                <Badge variant="info" className="ml-auto">{platform === 'mac' ? 'macOS' : 'Windows'}</Badge>
              </div>
              <div className="space-y-2">
                {SHORTCUTS.map((shortcut) => (
                  <div key={shortcut.action} className="flex items-center justify-between py-1.5">
                    <span className="text-sm text-white/60">{shortcut.action}</span>
                    <kbd className="text-xs bg-white/10 px-2 py-1 rounded font-mono">{formatShortcut([...shortcut.keys], platform)}</kbd>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
