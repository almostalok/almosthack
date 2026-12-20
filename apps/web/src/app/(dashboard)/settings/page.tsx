'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ROLE_PERMISSIONS } from '@almosthack/types';
import { ArrowUpRight, Github, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { apiClient } from '@/lib/api-client';

export default function SettingsPage() {
  const { user } = useAuth();
  const {
    data: github,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['github-status', user?.id],
    queryFn: () => apiClient.getGitHubConnectionStatus(),
    enabled: !!user,
  });
  if (!user) return null;
  const connection = isLoading
    ? 'Checking connection…'
    : isError
      ? 'Status unavailable'
      : !github?.isConnected
        ? 'Not linked'
        : github.connectionMode === 'cli'
          ? 'GitHub CLI · Public repositories'
          : github.connectionMode === 'fixture'
            ? 'Sample repositories'
            : 'Connected';
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <h1>Settings</h1>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="st-ticket p-6">
          <div className="space-y-2">
            <h2>{user.name}</h2>
            <p className="text-zinc-400 text-sm break-all">{user.email}</p>
            <p className="text-sm text-violet-300 capitalize">
              {user.roles.join(' · ').toLowerCase()}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link href="/profile" className="st-jump">
              Edit profile <ArrowUpRight />
            </Link>
            <Link href="/notifications" className="st-jump">
              Notifications <ArrowUpRight />
            </Link>
          </div>
        </section>
        <section className="st-ticket p-6">
          <h2 className="flex items-center gap-2">
            <Github size={21} /> GitHub
          </h2>
          <p className="text-zinc-300 text-sm">{connection}</p>
          {user.roles.includes('PARTICIPANT') && (
            <Link className="st-jump self-start" href="/repositories">
              Repositories <ArrowUpRight />
            </Link>
          )}
        </section>
      </div>
      <section className="border border-zinc-800 rounded-2xl bg-zinc-900 p-6 space-y-4">
        <h2 className="flex items-center gap-2">
          <ShieldCheck size={21} /> Role permissions
        </h2>
        {Object.entries(ROLE_PERMISSIONS).map(([role, perms]) => (
          <details key={role} className="border-t border-zinc-800 pt-3">
            <summary className="cursor-pointer capitalize">
              {role.toLowerCase()}{' '}
              {user.roles.includes(role) && (
                <span className="text-violet-300 text-xs ml-2">Your role</span>
              )}
              <span className="float-right text-sm text-zinc-400">{perms.length} permissions</span>
            </summary>
            <div className="flex flex-wrap gap-2 mt-3">
              {perms.map((permission) => (
                <code
                  className="text-xs break-all bg-zinc-800 rounded-lg px-2 py-1"
                  key={permission}
                >
                  {permission}
                </code>
              ))}
            </div>
          </details>
        ))}
      </section>
      <p className="text-zinc-400 text-sm">
        Use Ctrl or ⌘ with K to search and B to toggle the sidebar.
      </p>
    </div>
  );
}
