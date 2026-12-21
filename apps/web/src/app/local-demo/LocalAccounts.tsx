'use client';
import { useState } from 'react';

import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { Brand } from '../../demo/dashboard';

const event = '/hackathons/5be40000-0ac0-4000-a000-000000000001';
const accounts = [
  [
    'github',
    'GitHub captain',
    'GitHub Lab',
    'Check the live commit for Orbit, then open the workspace and submit your project.',
    '/repositories',
  ],
  [
    'participant',
    'Participant',
    'Ananya Rao',
    'Finish the Civic Lens draft and submit it for review.',
    '/workspace',
  ],
  [
    'teammate',
    'Teammate',
    'Dev Patel',
    'Accept the invitation to join Studio North and open the shared draft.',
    '/workspace',
  ],
  [
    'organizer',
    'Organizer',
    'Maya Shah',
    'Assign judges to new projects, publish rankings and issue certificates.',
    event,
  ],
  [
    'judge',
    'Judge',
    'Rohan Kapoor',
    'Review Orbit AI, score each criterion and submit feedback.',
    '/judging',
  ],
  [
    'admin',
    'Admin',
    'Isha Mehta',
    'Manage organization members, inspect events and review the audit trail.',
    '/organizations/5be40000-0ac0-4000-b000-000000000001',
  ],
  [
    'reviewer',
    'Second judge',
    'Priya Sen',
    'Check earlier evaluations or complete another assigned review.',
    '/judging',
  ],
] as const;

export default function LocalAccounts({ repo, owner }: { repo?: string; owner?: string }) {
  const { user, isLoading } = useAuth();
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  async function enter(id: string, href: string) {
    setPending(id);
    setError('');
    try {
      if (user) await apiClient.post('/auth/logout');
      await apiClient.post('/auth/login', {
        email: id + '@almosthack.test',
        password: 'BuildLocal!42',
      });
      window.location.assign(href);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start this session.');
      setPending('');
    }
  }

  const visible = accounts.filter(([id]) => id !== 'github' || owner);
  const current = visible.find(([id]) => user?.email === id + '@almosthack.test')?.[0];
  return (
    <div className="ah picker">
      <main>
        <div className="st-pick-head st-line">
          <a href="/" aria-label="Stride home">
            <Brand />
          </a>
          <span className="row">Local workspace</span>
        </div>
        {repo && (
          <section className="panel" style={{ marginBottom: 30 }}>
            <h2>demo/{repo} · main</h2>
            <p>Sample source for submission and review</p>
            <pre style={{ whiteSpace: 'pre-wrap', color: 'var(--st-link)', margin: '18px 0' }}>
              {
                'export function countOpen(items: {closed:boolean}[]) {\n  return items.filter(row => !row.closed).length;\n}'
              }
            </pre>
            <button className="btn" onClick={() => history.back()}>
              Back to workspace
            </button>
          </section>
        )}
        <h1>Choose a workspace</h1>
        <p>
          Switch accounts to test each step of a hackathon. Your changes stay in the local database.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="st-choices">
          {visible.map(([id, label, name, detail, href]) => (
            <button
              key={id}
              className={'st-ticket local-choice ' + (current === id ? 'st-picked' : '')}
              onClick={() => enter(id, href)}
              disabled={!!pending || isLoading}
            >
              <span className="st-card-title">
                <span>{label}</span>
              </span>
              <span className="accountDetail">
                {id === 'github'
                  ? 'Check the latest commit on ' +
                    owner +
                    '/orbit and submit the draft in GitHub Lab.'
                  : detail}
              </span>
              <span className="st-card-foot">
                {pending === id ? 'Signing in…' : name}
                {current === id ? ' · Current account' : ''}
              </span>
              <span className="enterAccount" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
        <section className="st-help">
          <h2>Buildspace Sprint</h2>
          <p>
            Accept the invitation as Teammate, submit as Participant, then assign the judges as
            Organizer. Once both judges finish scoring, return as Organizer to publish results and
            issue certificates.
          </p>
          <p>
            Use <b>Switch account</b> to return here.
          </p>
        </section>
      </main>
    </div>
  );
}
