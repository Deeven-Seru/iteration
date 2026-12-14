'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setError('');
    const { error: err } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
    setBusy(false);
    if (err) setError(err.message || 'Could not send code');
    else setSent(true);
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const { error: err } = await authClient.signIn.emailOtp({ email, otp });
    setBusy(false);
    if (err) setError(err.message || 'Invalid code');
    else router.push('/');
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="oo-brand" style={{ padding: 0 }}><span className="oo-dot" /> Iteration</div>
          <span style={{ fontSize: '.72rem', color: 'var(--primary)', fontWeight: 600, background: 'rgba(255,122,38,0.12)', padding: '3px 9px', borderRadius: 999 }}>
            Passwordless
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,122,38,0.14)', display: 'grid', placeItems: 'center', color: 'var(--primary)', flexShrink: 0 }}>
            {!sent ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="3" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            )}
          </div>
          <div>
            <h1 style={{ fontSize: '1.3rem', margin: 0 }}>{sent ? 'Check your inbox' : 'Welcome to Iteration'}</h1>
            <p style={{ margin: '2px 0 0', fontSize: '.86rem' }}>
              {sent ? `We sent a 6-digit code to ${email}` : 'No passwords to remember. Just your email.'}
            </p>
          </div>
        </div>

        {error && <p className="error" style={{ margin: 0 }}>{error}</p>}

        {!sent ? (
          <form onSubmit={sendCode} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              aria-label="Email address"
            />
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Sending code...' : 'Continue with Email →'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="000000"
              maxLength={6}
              style={{ letterSpacing: '0.35em', textAlign: 'center', fontSize: '1.2rem', fontWeight: 700 }}
              aria-label="6-digit verification code"
            />
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Verifying...' : 'Sign in to Workspace'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.8rem', color: 'var(--muted)', marginTop: 2 }}>
              <button type="button" onClick={() => { setSent(false); setOtp(''); setError(''); }} style={{ background: 'none', border: 0, color: 'var(--muted)', padding: 0 }}>
                ← Change email
              </button>
              <button type="button" disabled={busy} onClick={() => sendCode()} style={{ background: 'none', border: 0, color: 'var(--primary)', padding: 0, fontWeight: 600 }}>
                Resend code
              </button>
            </div>
          </form>
        )}

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: '.76rem', color: 'var(--muted)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span>Secured by Email OTP · Encrypted in transit</span>
        </div>
      </div>
    </main>
  );
}
