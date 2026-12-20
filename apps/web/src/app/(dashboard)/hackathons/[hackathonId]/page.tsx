'use client';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { EventBoard } from '@/components/analytics/EventBoard';
import type { HackathonEntity } from '@almosthack/types';
const modules = [
  'analytics',
  'configuration',
  'rules',
  'tracks',
  'registrations',
  'teams',
  'submissions',
  'integrity',
  'judging',
  'results',
  'leaderboard',
  'certificates',
  'announcements',
  'audit-logs',
  'settings',
];
export default function EventHome() {
  const { hackathonId: id } = useParams<{ hackathonId: string }>();
  const cache = useQueryClient();
  const { data: event, error } = useQuery<HackathonEntity>({
    queryKey: ['hackathon', id],
    queryFn: () => apiClient.getHackathon(id),
  });
  const change = useMutation({
    mutationFn: () =>
      event?.status === 'DRAFT' ? apiClient.publishHackathon(id) : apiClient.archiveHackathon(id),
    onSuccess: () => cache.invalidateQueries(),
  });
  if (!event) return <p>{error?.message || 'Loading event…'}</p>;
  return (
    <div className="st-event-home space-y-5 max-w-7xl mx-auto">
      <Link className="text-sm text-zinc-400" href="/hackathons">
        ← Hackathons
      </Link>
      <header className="flex gap-3 flex-wrap items-center">
        <h1 className="text-2xl font-semibold">{event.name}</h1>
        <span className="text-blue-400 text-xs">{event.status}</span>
        <Link className="st-jump ml-auto" href={'/hackathons/' + id + '/configuration'}>
          Manage event
        </Link>
        {['DRAFT', 'COMPLETED'].includes(event.status) && (
          <button
            className="ml-auto rounded-lg bg-blue-600 px-4 py-2 text-white"
            disabled={change.isPending}
            onClick={() => {
              if (confirm((event.status === 'DRAFT' ? 'Publish ' : 'Archive ') + event.name + '?'))
                change.mutate();
            }}
          >
            {event.status === 'DRAFT' ? 'Publish' : 'Archive'}
          </button>
        )}
      </header>
      {change.error && <p role="alert">{change.error.message}</p>}
      <EventBoard event={event} />
      <details className="moduleMap">
        <summary>All event tools</summary>
        <nav aria-label="Event management" className="flex flex-wrap gap-2">
          {modules.map((m) => (
            <Link
              className="capitalize px-3 py-2 bg-zinc-800 text-sm rounded-lg hover:bg-zinc-700"
              key={m}
              href={'/hackathons/' + id + '/' + m}
            >
              {m.replace('-', ' ')}
            </Link>
          ))}
        </nav>
      </details>
    </div>
  );
}
