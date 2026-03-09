import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { normalizeApiError } from '../lib/apiErrors';
import { verifyEmail } from '../api/auth.api';

const verificationPromises = new Map<string, Promise<void>>();

const runVerifyOnce = (token: string) => {
  const existing = verificationPromises.get(token);
  if (existing) {
    return existing;
  }

  const promise = verifyEmail({ token })
    .then(() => undefined)
    .finally(() => {
      verificationPromises.delete(token);
    });
  verificationPromises.set(token, promise);
  return promise;
};

export const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = useMemo(() => searchParams.get('token'), [searchParams]);
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }

    runVerifyOnce(token)
      .then(() => {
        setStatus('success');
        setMessage('Email verified. You can now sign in.');
      })
      .catch((err) => {
        const parsed = normalizeApiError(err);
        setStatus('error');
        setMessage(parsed.message || 'Verification failed.');
      });
  }, [token]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#12151d]/90 p-6 shadow-[0_24px_90px_-40px_rgba(34,211,238,0.45)] backdrop-blur">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/90">Forum</p>
        <h1 className="mt-2 text-3xl font-semibold">Verify email</h1>
        <p
          className={`mt-4 text-sm ${
            status === 'success'
              ? 'text-emerald-300'
              : status === 'error'
                ? 'text-red-400'
                : 'text-white/70'
          }`}
        >
          {message}
        </p>

        <div className="mt-6">
          <Link className="font-medium text-cyan-300 hover:text-cyan-200" to="/login">
            Go to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
