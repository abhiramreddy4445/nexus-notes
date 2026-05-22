'use client';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  Zap,
  Shield,
  WifiOff,
  Users,
  Sparkles,
  ArrowRight,
  Globe,
  Layers,
  Lock,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { useAuth } from '@/store/auth';

const features = [
  { icon: WifiOff, title: 'Offline-First', description: 'Works completely offline. Your notes are always available, even without internet.' },
  { icon: Layers, title: 'CRDT Sync', description: 'Conflict-free replicated data types ensure seamless merging across devices.' },
  { icon: Users, title: 'Real-time Collaboration', description: 'See live cursors and edits from your team. Collaborate in real-time.' },
  { icon: Shield, title: 'Local Storage', description: 'Your data stays on your device. IndexedDB persistence with no cloud dependency.' },
  { icon: Sparkles, title: 'Rich Editor', description: 'Markdown shortcuts, slash commands, code blocks, tables, and more.' },
  { icon: Lock, title: 'Privacy-First', description: 'End-to-end encryption ready. Your notes, your data, your control.' },
];

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, loadSession } = useAuth();

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      router.push('/dashboard');
    } else {
      router.push('/auth/register');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[120px]" />
      </div>

      {/* Navigation */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center font-bold text-lg shadow-lg shadow-cyan-500/20">N</div>
          <span className="text-xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Nexus Notes</span>
        </div>
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Button variant="accent" size="sm" onClick={() => router.push('/dashboard')}>Dashboard <ArrowRight size={16} /></Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => router.push('/auth/login')}>
                <LogIn size={16} /> Sign In
              </Button>
              <Button variant="accent" size="sm" onClick={() => router.push('/auth/register')}>Get Started <ArrowRight size={16} /></Button>
            </>
          )}
        </div>
      </motion.nav>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32">
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-center"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-8"
          >
            <Zap size={14} className="text-cyan-400" />
            <span className="text-sm text-white/60">Local-first. Conflict-free. Always available.</span>
          </motion.div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight mb-6">
            <span className="bg-gradient-to-b from-white via-white to-white/40 bg-clip-text text-transparent">Notes that</span>
            <br />
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">never lose data</span>
          </h1>

          <p className="text-lg sm:text-xl text-white/40 max-w-2xl mx-auto mb-10 leading-relaxed">
            A modern collaborative note-taking platform built on CRDTs. Write offline, sync automatically, collaborate in real-time. No conflicts, ever.
          </p>

          <div className="flex items-center justify-center gap-4">
            <Button variant="accent" size="lg" onClick={handleGetStarted}>Start Writing <ArrowRight size={18} /></Button>
            <Button variant="outline" size="lg" onClick={() => router.push('/dashboard')}>View Dashboard</Button>
          </div>

          {/* Mockup */}
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-20 relative"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-transparent to-transparent z-10 pointer-events-none" />
            <GlassCard className="p-1 max-w-4xl mx-auto">
              <div className="bg-[#0d0d15] rounded-lg overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500/80" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                    <div className="w-3 h-3 rounded-full bg-green-500/80" />
                  </div>
                  <div className="flex-1 text-center text-xs text-white/30">Nexus Notes</div>
                </div>
                <div className="flex">
                  <div className="w-48 border-r border-white/[0.06] p-3">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-6 h-6 rounded bg-gradient-to-br from-cyan-500 to-purple-500" />
                      <div className="text-xs font-semibold text-white/60">Workspace</div>
                    </div>
                    {['Getting Started', 'Project Notes', 'Ideas', 'Meeting Notes'].map((item, i) => (
                      <div key={item} className={`px-2 py-1.5 rounded text-xs mb-1 ${i === 0 ? 'bg-white/10 text-white' : 'text-white/30'}`}>📄 {item}</div>
                    ))}
                  </div>
                  <div className="flex-1 p-6">
                    <div className="text-2xl font-bold text-white/80 mb-4">Welcome to Nexus Notes</div>
                    <div className="space-y-2">
                      <div className="h-3 bg-white/5 rounded w-full" />
                      <div className="h-3 bg-white/5 rounded w-5/6" />
                      <div className="h-3 bg-white/5 rounded w-4/6" />
                      <div className="h-3 bg-white/5 rounded w-full" />
                      <div className="h-3 bg-white/5 rounded w-3/4" />
                    </div>
                    <div className="mt-6 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                      <div className="text-xs text-cyan-400">3 collaborators online</div>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pb-32">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Built for the modern workflow</span>
          </h2>
          <p className="text-white/40 max-w-xl mx-auto">Every feature designed around offline-first principles with seamless collaboration.</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ y: 20, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <GlassCard hover className="p-6 h-full">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center mb-4">
                  <feature.icon size={20} className="text-cyan-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{feature.description}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Tech stack */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pb-32">
        <GlassCard className="p-8 sm:p-12">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Powered by proven technology</h2>
            <p className="text-white/40">Built on battle-tested libraries for reliability and performance.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[{ name: 'Y.js', desc: 'CRDT Engine' }, { name: 'TipTap', desc: 'Rich Editor' }, { name: 'Next.js', desc: 'Framework' }, { name: 'Dexie.js', desc: 'IndexedDB' }].map((tech) => (
              <div key={tech.name} className="text-center">
                <div className="text-xl font-bold text-white mb-1">{tech.name}</div>
                <div className="text-xs text-white/40">{tech.desc}</div>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pb-32">
        <motion.div initial={{ y: 20, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} className="text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to start writing?</h2>
          <p className="text-white/40 mb-8 max-w-md mx-auto">No sign-up required. Your data stays on your device. Start writing instantly.</p>
          <Button variant="accent" size="lg" onClick={handleGetStarted}>Launch Editor <ArrowRight size={18} /></Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] py-8">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="text-sm text-white/30">Nexus Notes — Local-first collaborative notes</div>
          <div className="flex items-center gap-4">
            <a href="#" className="text-white/30 hover:text-white transition-colors"><Globe size={18} /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}
