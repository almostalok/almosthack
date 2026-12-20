'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useEvents, eventHref } from '@/hooks/use-shell-state';
import { JoinEvent } from '@/components/hacker-experience/HackerDashboardView';
import { useRouter } from 'next/navigation';
export default function HackathonsPage() {
  const { data: events = [], isLoading, error } = useEvents();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const router = useRouter();
  const filtered = events
    .filter(
      (e) =>
        (!filter || filter === e.status) &&
        e.name.toLowerCase().includes(search.trim().toLowerCase())
    )
    .sort((a, b) => Number(b.status === 'LIVE') - Number(a.status === 'LIVE'));
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <header className="flex items-center gap-4 flex-wrap">
        <h1 className="mr-auto text-2xl font-semibold">Hackathons</h1>
        <Link href="/organizations" className="text-sm">
          Organizations
        </Link>
        <Link
          href="/hackathons/new"
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm"
        >
          + Create hackathon
        </Link>
      </header>
      <div className="flex flex-wrap gap-3 text-sm">
        <input
          value={search}
          aria-label="Search hackathons"
          placeholder="Search events…"
          onChange={(e) => setSearch(e.target.value)}
          className="px-4 py-2 rounded-lg bg-zinc-900 flex-1"
        />
        <select
          aria-label="Event status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 rounded-lg bg-zinc-900"
        >
          <option value="">All statuses</option>
          {['DRAFT', 'PUBLISHED', 'LIVE', 'COMPLETED', 'ARCHIVED'].map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </div>
      {isLoading ? (
        'Loading events…'
      ) : error ? (
        <p role="alert">{error.message}</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-zinc-400">
          {events.length
            ? 'No events match these filters.'
            : 'No events yet. Register below or create an organization to host one.'}
        </p>
      ) : (
        <div className="st-event-grid grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((e) => (
            <Link
              key={e.role + e.id}
              data-live={e.status === 'LIVE'}
              href={eventHref(e)}
              className="st-ticket rounded-2xl bg-zinc-900 border border-zinc-800 p-6 hover:border-blue-500"
            >
              <div className="flex justify-between text-xs text-zinc-400">
                <span>{e.role}</span>
                <span className="text-blue-400">{e.status}</span>
              </div>
              <h2 className="text-lg font-semibold my-5">{e.name}</h2>
              <span className="text-sm text-zinc-400">Open workspace →</span>
            </Link>
          ))}
        </div>
      )}
      <JoinEvent onJoin={(id) => router.push('/hackathons/' + id + '/workspace')} />
    </div>
  );
}
