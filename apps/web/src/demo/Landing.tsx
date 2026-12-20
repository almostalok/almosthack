import React, { useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  Users,
  Boxes,
  FolderGit2,
  Gavel,
  Medal,
  Bell,
  Search,
  Plus,
  ShieldCheck,
  Code2,
  Rocket,
  BarChart3,
} from 'lucide-react';
import { Brand } from './Brand';
import { EventBoard } from './dashboard';
import { initial, roles } from './model';

const pages = [
  'Overview',
  'Registrations',
  'Teams',
  'Submissions',
  'Judging',
  'Results',
  'Analytics',
];
const faq = [
  [
    'Can I try Stride without signing up?',
    'Yes. Explore the dashboard and switch roles in the demo. Your changes stay in this browser. Sign in to work with shared events.',
  ],
  [
    'What happens when a team submits?',
    'Stride records the commit on the linked repository’s default branch. Judges can use that snapshot to review the work as it stood at submission.',
  ],
  [
    'How do teams see their results?',
    'Once the organizer publishes the rankings, teams can view their scores and feedback. Organizers can also issue certificates that participants can share.',
  ],
];
const descriptions = [
  [
    'Run the event',
    'Set up tracks, manage registrations, assign judges and publish the final rankings.',
  ],
  [
    'Build with your team',
    'Invite teammates, link your GitHub repository and submit a project from one workspace.',
  ],
  [
    'Score each project',
    'Open your assignments, score against a shared rubric and leave useful feedback.',
  ],
  [
    'Manage the organization',
    'Review accounts, check events across your organization and follow changes in the audit log.',
  ],
];
export function Landing({
  enter,
  offline,
}: {
  enter: (i?: number, page?: string) => void;
  offline: boolean;
}) {
  const [event] = useState(() => initial().events[0]);
  const jump = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
  const visit = (page: string) => enter(0, page);
  return (
    <div className="ah landing">
      <header className="st-head">
        <Brand />
        <div className="st-links">
          <button onClick={() => jump('product')}>Product</button>
          <button onClick={() => jump('roles')}>Roles</button>
          <button onClick={() => jump('faq')}>FAQ</button>
        </div>
        <div className="row">
          {!offline && <a href="/login">Sign in</a>}
          {offline ? (
            <button className="btn primary" onClick={() => enter()}>
              Open demo <ArrowUpRight />
            </button>
          ) : (
            <a className="btn primary" href="/register">
              Get started <ArrowUpRight />
            </a>
          )}
        </div>
      </header>
      <div className="st-hero">
        <h1>
          Hackathons, <em>in stride.</em>
        </h1>
        <p>
          Bring teams, code and judging together. Run your entire hackathon from the first signup to
          the final score.
        </p>
        <div className="row">
          <button className="btn primary" onClick={() => enter()}>
            Explore dashboard <ArrowRight />
          </button>
          <button className="btn" onClick={() => jump('roles')}>
            Choose a role <ChevronDown />
          </button>
        </div>
      </div>
      <div className="st-glow">
        <div id="product" className="st-product">
          <div className="st-rail">
            <Brand />
            {[LayoutGrid, Users, Boxes, FolderGit2, Gavel, Medal, BarChart3].map((Icon, i) => (
              <button key={i} onClick={() => visit(pages[i])}>
                <Icon />
                {pages[i]}
              </button>
            ))}
            <button className="st-person" onClick={() => enter(0, 'Profile')}>
              <span>AM</span>Aarav Mehta
            </button>
          </div>
          <div className="st-preview">
            <div className="st-line">
              <h2>Dashboard</h2>
              <div className="st-capsule">
                <button aria-label="Browse hackathons" onClick={() => visit('Hackathons')}>
                  <Search />
                </button>
                <button aria-label="View notifications" onClick={() => visit('Notifications')}>
                  <Bell />
                </button>
                <button aria-label="View profile" onClick={() => visit('Profile')}>
                  AM
                </button>
              </div>
            </div>
            <div className="st-line st-event">
              <button onClick={() => visit('Hackathons')}>
                {event.name} <ChevronDown />
              </button>
              <button className="st-jump" onClick={() => visit('Configuration')}>
                Manage event <ArrowUpRight />
              </button>
            </div>
            <EventBoard event={event} go={visit} />
          </div>
        </div>
      </div>
      <section className="st-roles" id="roles">
        <h2>One event, four perspectives.</h2>
        <p>Pick a role to try it with sample projects. Switch at any time.</p>
        <div>
          {[Rocket, Code2, Gavel, ShieldCheck].map((Icon, i) => (
            <button className="st-ticket" key={i} onClick={() => enter(i)}>
              <span className="st-line">
                <Icon />
                {roles[i]} <ArrowUpRight />
              </span>
              <h3>{descriptions[i][0]}</h3>
              <p>{descriptions[i][1]}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="st-faq" id="faq">
        <h2>Questions</h2>
        <div>
          {faq.map(([q, answer]) => (
            <details key={q}>
              <summary>
                {q} <Plus />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <footer className="st-line">
        <Brand />
        <button onClick={() => enter()}>
          Open demo <ArrowUpRight />
        </button>
      </footer>
    </div>
  );
}
