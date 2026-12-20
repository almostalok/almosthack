'use client';
import { Print } from '../../demo/Print';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../providers/auth-provider';
import { ApiClientError } from '@almosthack/api-client';
import { Brand } from '../../demo/dashboard';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [name, setName] = useState('');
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

    if (!name.trim()) {
      setErrorMsg('Full name is required.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('Email address is required.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      router.push('/overview');
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        if (err.code === 'EMAIL_ALREADY_EXISTS') {
          setErrorMsg('An account with this email address already exists.');
        } else {
          setErrorMsg(err.message || 'Registration failed. Please check inputs.');
        }
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('An unexpected error occurred during registration.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthLoading) return <div className="ah auth">Checking session…</div>;
  return (
    <main className="ah auth">
      <Print variant={1} />
      <section className="panel">
        <Link href="/">
          <Brand />
        </Link>
        <h1>Create account</h1>
        {errorMsg && <p role="alert">{errorMsg}</p>}
        <form onSubmit={handleSubmit}>
          <label>
            Full name
            <input
              value={name}
              onChange={(a) => setName(a.target.value)}
              autoComplete="name"
              required
            />
          </label>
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
            Password · 8 characters minimum
            <input
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(a) => setPassword(a.target.value)}
              required
            />
          </label>
          <button disabled={isSubmitting} className="btn primary">
            Register
          </button>
        </form>
        <Link href="/login">Sign in instead</Link>
        <Link className="btn" href="/demo">
          Explore with demo data
        </Link>
      </section>
    </main>
  );
}
