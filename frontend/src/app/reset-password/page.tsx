"use client";

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import api, { apiError } from '@/lib/api';
import Button from '@/components/ui/Button';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [reset, setReset] = useState(false);

  useEffect(() => {
    if (!token) toast.error('Invalid or missing reset token.');
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    if (!token) return;
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Password updated.');
      setReset(true);
    } catch (err) {
      toast.error(apiError(err, 'Reset failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className='min-h-screen flex items-center justify-center bg-surface-light px-4'>
      <div className='w-full max-w-md bg-surface/90 border border-brand-200/70 rounded-3xl shadow-soft p-8'>
        <Link href='/' className='block text-3xl font-black tracking-[-0.05em] text-stone-950 text-center mb-2'>
          gatek3pt
        </Link>
        <h1 className='text-xl font-black text-center mb-6 uppercase tracking-[-0.02em]'>New password</h1>

        {reset ? (
          <p className='text-center text-stone-600'>Password updated. You can close this window.</p>
        ) : !token ? (
          <p className='text-center text-stone-600'>Invalid or missing reset token.</p>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='block text-sm font-semibold text-stone-700 mb-1'>New password</label>
              <input
                type='password'
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className='w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700'
                placeholder='••••••••'
              />
            </div>
            <div>
              <label className='block text-sm font-semibold text-stone-700 mb-1'>Confirm password</label>
              <input
                type='password'
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className='w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700'
                placeholder='••••••••'
              />
            </div>
            <Button type='submit' isLoading={loading} className='w-full'>
              Reset password
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
