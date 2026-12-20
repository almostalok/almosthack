'use client';
import { Print } from '../../demo/Print';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../providers/auth-provider';
import { ApiClientError } from '@almosthack/api-client';
import { Brand } from '../../demo/dashboard';

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !isAuthLoading) {
      router.push('/overview');
    }
  }, [isAuthenticated, isAuthLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email, password });
      router.push('/overview');
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message || 'Invalid email or password.');
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('An unexpected error occurred during login.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthLoading) return <div className="ah auth">Checking session…</div>;
  return (
    <main className="ah auth">
      <Print />
      <section className="panel">
        <Link href="/">
          <Brand />
        </Link>
        <h1>Welcome back</h1>
        {errorMsg && <p role="alert">{errorMsg}</p>}
        <form onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(a) => setEmail(a.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(a) => setPassword(a.target.value)}
              required
            />
          </label>
          <button disabled={isSubmitting} className="btn primary">
            Sign in
          </button>
        </form>
        <Link href="/register">Create an account</Link>
        <Link className="btn" href="/demo">
          Explore with demo data
        </Link>
      </section>
    </main>
  );
}
