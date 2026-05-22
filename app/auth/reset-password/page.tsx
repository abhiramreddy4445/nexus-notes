'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Lock, ArrowRight, ArrowLeft, Loader2, Eye, EyeOff, Check, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GlassCard } from '@/components/ui/glass-card';
import { useOnline } from '@/hooks/useOnline';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-cyan-400" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const initialIdentifier = searchParams.get('identifier') || '';

  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'verify' | 'reset' | 'done'>('verify');
  const [resetToken, setResetToken] = useState('');
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'medium' | 'strong'>('weak');
  const router = useRouter();
  const isOnline = useOnline();

  useEffect(() => {
    if (newPassword.length === 0) setPasswordStrength('weak');
    else if (newPassword.length < 8) setPasswordStrength('weak');
    else if (/[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) && /[^a-zA-Z0-9]/.test(newPassword)) setPasswordStrength('strong');
    else setPasswordStrength('medium');
  }, [newPassword]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your username or email');
      return;
    }
    if (!code.trim() || code.trim().length !== 6) {
      setError('Please enter the 6-digit reset code from your email');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/verify-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), code: code.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Invalid code');
        return;
      }

      setResetToken(data.resetToken);
      setStep('reset');
    } catch {
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken, newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Password reset failed');
        return;
      }

      setStep('done');
    } catch {
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  const strengthColors = { weak: 'bg-red-500', medium: 'bg-amber-500', strong: 'bg-emerald-500' };
  const strengthWidths = { weak: 'w-1/3', medium: 'w-2/3', strong: 'w-full' };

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
            {step === 'verify' && 'Enter Reset Code'}
            {step === 'reset' && 'New Password'}
            {step === 'done' && 'Password Reset!'}
          </h1>
          <p className="text-white/40 mt-1">
            {step === 'verify' && 'Check your email for the 6-digit code'}
            {step === 'reset' && 'Choose a strong new password'}
            {step === 'done' && 'Your password has been changed successfully'}
          </p>
        </div>

        <GlassCard className="p-8">
          {step === 'verify' && (
            <form onSubmit={handleVerify} className="space-y-5">
              {error && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
                  {error}
                </motion.div>
              )}

              <div>
                <label className="text-sm text-white/60 mb-2 block">Username or Email</label>
                <Input
                  type="text"
                  placeholder="Your username or email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm text-white/60 mb-2 block">Reset Code</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <Input
                    type="text"
                    placeholder="Enter 6-digit code from email"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="pl-10 text-center text-lg tracking-[0.3em] font-mono"
                    required
                    maxLength={6}
                    inputMode="numeric"
                  />
                </div>
              </div>

              <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : <>Verify Code <ArrowRight size={18} /></>}
              </Button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-5">
              {error && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg">
                  {error}
                </motion.div>
              )}

              <div>
                <label className="text-sm text-white/60 mb-2 block">New Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-10 pr-10"
                    required
                    minLength={6}
                    autoFocus
                    autoComplete="new-password"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {newPassword.length > 0 && (
                  <div className="mt-2">
                    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                      <div className={`h-full ${strengthColors[passwordStrength]} ${strengthWidths[passwordStrength]} transition-all duration-300 rounded-full`} />
                    </div>
                    <p className={`text-xs mt-1 ${passwordStrength === 'weak' ? 'text-red-400' : passwordStrength === 'medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {passwordStrength === 'weak' ? 'Weak — add uppercase, numbers, and symbols' : passwordStrength === 'medium' ? 'Medium — add symbols for stronger' : 'Strong password'}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm text-white/60 mb-2 block">Confirm Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
                  <Input type={showPassword ? 'text' : 'password'} placeholder="Re-enter password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="pl-10" required autoComplete="new-password" />
                </div>
                {confirmPassword && newPassword !== confirmPassword && <p className="text-xs text-red-400 mt-1">Passwords do not match</p>}
              </div>

              <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading || newPassword !== confirmPassword || newPassword.length < 6}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : <>Reset Password <ArrowRight size={18} /></>}
              </Button>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-5 text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 15 }} className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto">
                <Check size={32} className="text-emerald-400" />
              </motion.div>
              <p className="text-white/60 text-sm">Your password has been reset. All previous sessions have been invalidated for security.</p>
              <Button variant="accent" size="lg" className="w-full" onClick={() => router.push('/auth/login')}>
                Sign In with New Password <ArrowRight size={18} />
              </Button>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-white/[0.06] text-center">
            <button onClick={() => router.push('/auth/login')} className="text-sm text-white/40 hover:text-white transition-colors inline-flex items-center gap-1">
              <ArrowLeft size={14} /> Back to sign in
            </button>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
