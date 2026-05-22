'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { User, ArrowRight, ArrowLeft, Loader2, WifiOff, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GlassCard } from '@/components/ui/glass-card';
import { useOnline } from '@/hooks/useOnline';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const router = useRouter();
  const isOnline = useOnline();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your username or email');
      return;
    }

    if (!isOnline) {
      setError('Internet connection required for password recovery.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to process request');
        return;
      }

      // Always show success — never reveal whether account exists
      setSent(true);
    } catch {
      setError('Cannot connect to server. Internet required for password recovery.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center font-bold text-2xl shadow-lg shadow-cyan-500/20 mx-auto mb-4">
            N
          </div>
          <h1 className="text-2xl font-bold text-white">
            {sent ? 'Check Your Email' : 'Forgot Password?'}
          </h1>
          <p className="text-white/40 mt-1">
            {sent
              ? 'If an account exists, a reset code has been sent to the registered email'
              : 'Enter your username or email to receive a reset code'}
          </p>
        </div>

        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg mb-4"
          >
            <WifiOff size={16} />
            <span>Internet connection required for password recovery.</span>
          </motion.div>
        )}

        <GlassCard className="p-8">
          {!sent ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg"
                >
                  {error}
                </motion.div>
              )}

              <div>
                <label className="text-sm text-white/60 mb-2 block">Username or Email</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <Input
                    type="text"
                    placeholder="Enter your username or email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="pl-10"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading || !isOnline}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : <>Send Reset Code <ArrowRight size={18} /></>}
              </Button>
            </form>
          ) : (
            <div className="space-y-5 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto"
              >
                <Mail size={28} className="text-cyan-400" />
              </motion.div>
              <p className="text-white/60 text-sm">
                We&apos;ve sent a 6-digit reset code to the email address associated with your account.
                The code expires in 10 minutes.
              </p>
              <Button
                variant="accent"
                size="lg"
                className="w-full"
                onClick={() => router.push(`/auth/reset-password?identifier=${encodeURIComponent(identifier)}`)}
              >
                Enter Reset Code <ArrowRight size={18} />
              </Button>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-white/[0.06] text-center">
            <button
              onClick={() => router.push('/auth/login')}
              className="text-sm text-white/40 hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft size={14} /> Back to sign in
            </button>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
