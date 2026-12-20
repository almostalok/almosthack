'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/auth-provider';
import { apiClient } from '@/lib/api-client';
import type { HackathonEntity, TeamEntity } from '@almosthack/types';
import { Github } from 'lucide-react';
import Link from 'next/link';

function EventRepository({ event }: { event: HackathonEntity }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [slug, setSlug] = useState('');
  const {
    data: team,
    isLoading,
    error,
  } = useQuery<TeamEntity | null>({
    queryKey: ['hacker-my-team', event.id],
    queryFn: () => apiClient.getMyTeam(event.id),
  });
  const {
    data: repo,
    isLoading: loadingRepo,
    error: repoError,
  } = useQuery<{ repositoryFullName: string; repositoryUrl: string } | null>({
    queryKey: ['team-repository', team?.id],
    queryFn: () => apiClient.getTeamRepository(team!.id),
    enabled: !!team,
    retry: false,
  });
  const { data: github } = useQuery({
    queryKey: ['github-status', user?.id],
    queryFn: () => apiClient.getGitHubConnectionStatus(),
    enabled: !!team,
  });
  const action = useMutation({
    mutationFn: async (kind: 'oauth' | 'link' | 'unlink') => {
      if (!team) return;
      if (kind === 'oauth') {
        const result = await apiClient.startGitHubConnect(team.id);
        window.location.assign(result.url);
        return;
      }
      if (kind === 'unlink') {
        await apiClient.disconnectTeamRepository(team.id);
      } else {
        const [owner, repo] = slug.trim().split('/');
        await apiClient.connectTeamRepository(team.id, { owner, repo });
      }
      await cache.invalidateQueries({ queryKey: ['team-repository', team.id] });
    },
  });
  const captain = team?.members?.some((m) => m.userId === user?.id && m.role === 'CAPTAIN');
  const live = github?.connectionMode === 'cli';
  const head = useQuery({
    queryKey: ['github-head', team?.id, repo?.repositoryFullName, user?.id],
    enabled: !!(live && captain && repo),
    queryFn: () =>
      apiClient.get<{ sha: string; branch: string; checkedAt: string }>(
        '/teams/' + team!.id + '/repository/head'
      ),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const btn =
    'rounded-lg bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-sm disabled:opacity-50';
  return (
    <section className="st-ticket rounded-2xl p-6 bg-zinc-900 border border-white/10 space-y-4 text-zinc-100">
      <h2 className="font-semibold">
        {event.name} {team && ' · ' + team.name}
      </h2>
      {isLoading || loadingRepo ? (
        <p>Loading repository…</p>
      ) : error || repoError ? (
        <p role="alert">{(error || repoError)?.message}</p>
      ) : !team ? (
        <p>Create or join a team to link a repository.</p>
      ) : (
        <>
          {repo && (
            <a href={repo.repositoryUrl} className="block underline">
              {repo.repositoryFullName}
            </a>
          )}
          {live && captain && repo && (
            <div className="rounded-xl bg-zinc-950 p-4 space-y-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>Latest commit on GitHub</span>
                <button className={btn} disabled={head.isFetching} onClick={() => head.refetch()}>
                  {head.isFetching ? 'Checking…' : 'Refresh commit'}
                </button>
              </div>
              {head.data && (
                <p>
                  {head.data.branch} ·{' '}
                  <a
                    className="text-blue-300 font-mono underline"
                    href={repo.repositoryUrl + '/commit/' + head.data.sha}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {head.data.sha.slice(0, 10)}
                  </a>{' '}
                  · Checked {new Date(head.data.checkedAt).toLocaleString()}
                </p>
              )}
              {head.error && (
                <p role="alert" className="text-red-300">
                  {head.error.message}
                </p>
              )}
            </div>
          )}
          {captain ? (
            <div className="flex flex-wrap items-center gap-3">
              {!github?.isConnected ? (
                <button
                  className={btn}
                  disabled={action.isPending}
                  onClick={() => action.mutate('oauth')}
                >
                  Connect GitHub account
                </button>
              ) : (
                <span className="text-sm text-emerald-400">
                  {live
                    ? 'GitHub CLI · Public repositories · Read only'
                    : github.connectionMode === 'fixture'
                      ? 'Sample repository mode'
                      : 'GitHub connected'}
                </span>
              )}
              {repo ? (
                <button
                  disabled={action.isPending}
                  className="text-sm text-red-300"
                  onClick={() => {
                    if (
                      window.confirm('Disconnect ' + repo.repositoryFullName + ' from this team?')
                    )
                      action.mutate('unlink');
                  }}
                >
                  Disconnect repository
                </button>
              ) : (
                github?.isConnected && (
                  <form
                    className="flex flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      action.mutate('link');
                    }}
                  >
                    <input
                      required
                      pattern="[^/ ]+/[^/ ]+"
                      aria-label="Repository owner and name"
                      placeholder="owner/repository"
                      className="bg-zinc-800 rounded-lg px-3 py-2"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                    />
                    <button disabled={action.isPending} className={btn}>
                      Link repository
                    </button>
                  </form>
                )
              )}
            </div>
          ) : (
            !repo && <p>The team captain can connect a repository.</p>
          )}
        </>
      )}
      {action.error && (
        <p role="alert" className="text-red-400">
          {action.error.message}
        </p>
      )}
      <Link
        className="inline-block text-blue-400 text-sm"
        href={'/hackathons/' + event.id + '/workspace'}
      >
        Open workspace →
      </Link>
    </section>
  );
}
export default function RepositoriesPage() {
  const { user } = useAuth();
  const {
    data: events = [],
    isLoading,
    error,
  } = useQuery<HackathonEntity[]>({
    queryKey: ['hacker-hackathons', user?.id],
    queryFn: () => apiClient.getHackathons(),
  });
  return (
    <main className="space-y-5 max-w-5xl mx-auto st-repositories">
      <h1 className="flex gap-3 items-center text-xl font-semibold">
        <Github />
        Team repositories
      </h1>
      <p>
        Connect the repository your team will submit. Finalizing captures the latest commit on its
        default branch.
      </p>
      {isLoading ? (
        'Loading teams…'
      ) : error ? (
        error.message
      ) : events.length ? (
        [...events]
          .sort((a, b) => Number(b.name === 'GitHub Lab') - Number(a.name === 'GitHub Lab'))
          .map((event) => <EventRepository key={event.id} event={event} />)
      ) : (
        <Link href="/workspace" className="text-blue-400">
          Register for a hackathon →
        </Link>
      )}
    </main>
  );
}
