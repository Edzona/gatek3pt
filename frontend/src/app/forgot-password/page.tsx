"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import api, { apiError } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import Button from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const logout = useAuthStore((s) => s.logout);
  const [email, setEmail] = useState('');

  useEffect(() => {
    logout();
  }, [logout]);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('If an account exists, a reset link has been sent.');
    } catch (err) {
      toast.error(apiError(err, 'Request failed'));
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
        <h1 className='text-xl font-black text-center mb-6 uppercase tracking-[-0.02em]'>Reset your password</h1>

        {sent ? (
          <p className='text-center text-stone-600'>Check your inbox for a reset link.</p>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='block text-sm font-semibold text-stone-700 mb-1'>Email</label>
              <input
                type='email'
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className='w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700'
                placeholder='you@example.com'
              />
            </div>
            <Button type='submit' isLoading={loading} className='w-full'>
              Send reset link
            </Button>
          </form>
        )}

        
      </div>
    </main>
  );
}
