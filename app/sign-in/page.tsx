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

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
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
        <div className="oo-brand"><span className="oo-dot" /> Iteration</div>
        <h1>{sent ? 'Enter verification code' : 'Sign in to Iteration'}</h1>
        <p>{sent ? `We sent a 6-digit code to ${email}` : 'Passwordless sign-in via Email OTP.'}</p>
        {error && <p className="error">{error}</p>}
        {!sent ? (
          <form onSubmit={sendCode} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            <button className="btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Send code'}</button>
          </form>
        ) : (
          <form onSubmit={verifyCode} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input type="text" required value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit code" maxLength={6} />
            <button className="btn-primary" disabled={busy}>{busy ? 'Verifying...' : 'Sign in'}</button>
          </form>
        )}
      </div>
    </main>
  );
}
