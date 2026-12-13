import { betterAuth } from 'better-auth';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP } from 'better-auth/plugins';
import { getDb, getMongoClient } from './db';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let authInstance: any = null;

async function sendOtpEmail(email: string, otp: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[Iteration OTP] ${email} -> ${otp}`);
    return;
  }
  const from = process.env.OTP_FROM_EMAIL || 'onboarding@resend.dev';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `Your Iteration sign-in code: ${otp}`,
      text: `Your Iteration verification code is ${otp}. It expires in 5 minutes.`,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend error (${res.status}): ${body}`);
  }
}

export async function getAuth() {
  if (authInstance) return authInstance;
  const [client, db] = await Promise.all([getMongoClient(), getDb()]);
  authInstance = betterAuth({
    database: mongodbAdapter(db, { client, transaction: false }),
    baseURL: process.env.APP_URL || 'http://localhost:3000',
    secret: process.env.BETTER_AUTH_SECRET || 'dev-secret-change-me-in-production',
    emailAndPassword: { enabled: false },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 3,
        async sendVerificationOTP({ email, otp }) {
          await sendOtpEmail(email, otp);
        },
      }),
      nextCookies(),
    ],
  });
  return authInstance;
}
