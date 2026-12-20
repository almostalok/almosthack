import React, { useState } from 'react';
import {
  Users,
  Boxes,
  FolderGit2,
  ClipboardCheck,
  ArrowUpRight,
  Activity,
  PieChart,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  GitPullRequest,
  MessageSquare,
  Flag,
} from 'lucide-react';
import { colors, EventData, initials, Project, score } from './model';

export { Brand } from './Brand';
import { EventDesk, WorkList } from './Focus';
export function Status({ value }: { value: string }) {
  return (
    <span
      className={
        'pill ' +
        (['Cleared', 'Open', 'Published', 'Accepted', 'Scored', 'Active'].includes(value)
          ? 'good'
          : ['Rejected', 'Flagged', 'Revoked', 'Suspended'].includes(value)
            ? 'bad'
            : ['Pending', 'Unassigned', 'Draft'].includes(value)
              ? 'wait'
              : 'blue')
      }
    >
      {value}
    </span>
  );
}
export function Avatar({ name, i = 0 }: { name: string; i?: number }) {
  const c = colors[i % 5];
  return (
    <span aria-hidden="true" className="avatar" style={{ background: c + '22', color: c }}>
      {initials(name)}
    </span>
  );
}
export function Projects({
  items,
  open,
  ranking = false,
}: {
  items: Project[];
  open: (p: Project) => void;
  ranking?: boolean;
}) {
  return items.length ? (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>{ranking ? 'Rank' : 'Project'}</th>
            <th>{ranking ? 'Project' : 'Team'}</th>
            <th>Track</th>
            <th>{ranking ? 'Score' : 'Status'}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((p, i) => (
            <tr key={p.team} onClick={() => open(p)}>
              <td>
                {ranking ? (
                  '#' + (i + 1)
                ) : (
                  <button>
                    <Avatar name={p.title} i={i} />
                    {p.title}
                  </button>
                )}
              </td>
              <td>{ranking ? <button>{p.title}</button> : p.team}</td>
              <td>{p.track}</td>
              <td>
                {ranking ? (
                  score(p).toFixed(1)
                ) : (
                  <Status value={p.points.length ? 'Scored' : p.review} />
                )}
              </td>
              <td>
                <ArrowUpRight size={15} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="empty">No projects here yet.</p>
  );
}
function path(data: number[], max: number) {
  const pts = data.map((v, i) => [(i * 600) / (data.length - 1), 160 - (v * 150) / max]);
  return pts
    .map(([x, y], i) => {
      if (!i) return 'M0 ' + y;
      const [a, b] = pts[i - 1];
      return (
        'C' +
        (a + (x - a) * 0.45) +
        ' ' +
        b +
        ' ' +
        (x - (x - a) * 0.45) +
        ' ' +
        y +
        ' ' +
        x +
        ' ' +
        y
      );
    })
    .join(' ');
}
export function Metrics({ event: e, go }: { event: EventData; go: (s: string) => void }) {
  const [days, setDays] = useState(30),
    [hover, setHover] = useState<number | null>(null);
  const people = e.people.filter((p) => p.status !== 'Rejected');
  const history = Array.from({ length: 30 }, (_, i) => people.filter((p) => p.day === i).length);
  const series = history.slice(-days);
  const max = Math.max(4, Math.ceil(Math.max(...series) / 4) * 4);
  const date = (i: number) => {
    const d = new Date(e.date + 'T12:00:00');
    d.setDate(d.getDate() - days + 1 + i);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  const counts = e.tracks.map((t) => e.projects.filter((p) => p.track === t).length);
  let sum = 0;
  const ring = counts
    .map((n, i) => {
      const start = sum;
      sum += (100 * n) / (e.projects.length || 1);
      return colors[i % 5] + ' ' + start + '% ' + sum + '%';
    })
    .join(',');
  const done = e.projects.filter((p) => p.points.length).length;
  const index = hover ?? series.indexOf(Math.max(...series));
  const x = (index * 100) / (days - 1);
  return (
    <>
      <div className="metrics">
        {[Users, Boxes, FolderGit2, ClipboardCheck].map((Icon, i) => (
          <button
            className="panel metric"
            key={i}
            onClick={() => go(['Registrations', 'Teams', 'Submissions', 'Judging'][i])}
          >
            <span className="row">
              <Icon size={17} />
              {['Registrations', 'Teams', 'Submissions', 'Evaluations'][i]}
              <ArrowUpRight size={15} className="push" />
            </span>
            <strong>
              {[people.length, e.teams.length, e.projects.length, done][i].toLocaleString()}
            </strong>
            <span className="small">
              {
                [
                  <>
                    <b>+{history[29]}</b> on {date(days - 1)}
                  </>,
                  e.teams.length + ' formed',
                  Math.round((e.projects.length * 100) / (e.teams.length || 1)) + '% of teams',
                  Math.round((done * 100) / (e.projects.length || 1)) + '% complete',
                ][i]
              }
            </span>
          </button>
        ))}
      </div>
      <div className="columns">
        <section className="panel">
          <div className="row">
            <Activity /> <h3>Registration activity</h3>
            <label className="push row select">
              <select
                aria-label="Registration period"
                value={days}
                onChange={(a) => {
                  setDays(+a.target.value);
                  setHover(null);
                }}
              >
                {[7, 14, 30].map((d) => (
                  <option key={d} value={d}>
                    Last {d} days
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
          </div>
          <div
            className="graph"
            onPointerLeave={() => setHover(null)}
            onPointerMove={(a) => {
              const box = a.currentTarget.getBoundingClientRect();
              setHover(
                Math.max(
                  0,
                  Math.min(days - 1, Math.round(((a.clientX - box.left) * (days - 1)) / box.width))
                )
              );
            }}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <div className="gridline" style={{ top: 25 * i + '%' }} key={i}>
                <span>{max - (i * max) / 4}</span>
              </div>
            ))}
            <svg viewBox="0 0 600 160" preserveAspectRatio="none">
              <defs>
                <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#b9a6ff" stopOpacity=".38" />
                  <stop offset="1" stopColor="#b9a6ff" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <path d={path(series, max) + ' L600 160H0Z'} fill="url(#fill)" />
              <path
                d={path(series, max)}
                stroke="#b9a6ff"
                strokeWidth="2.5"
                fill="none"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div className="marker" style={{ left: x + '%' }}>
              <i style={{ top: 100 - (series[index] * 93.75) / max + '%' }} />
              <span style={x > 60 ? { right: 9 } : { left: 9 }}>
                {date(index)} · {series[index]} joined
              </span>
            </div>
            <div className="axis">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i}>{date(Math.round(((days - 1) * i) / 4))}</span>
              ))}
            </div>
          </div>
        </section>
        <section className="panel">
          <div className="row">
            <PieChart />
            <h3>Projects by track</h3>
            <button className="push" aria-label="View tracks" onClick={() => go('Tracks')}>
              <ArrowUpRight />
            </button>
          </div>
          <div className="breakdown">
            <div
              className="donut"
              style={{ background: e.projects.length ? 'conic-gradient(' + ring + ')' : '#32343c' }}
            >
              <div>
                <strong>{e.projects.length}</strong>Projects
              </div>
            </div>
            <div className="legend">
              {e.tracks.map((t, i) => (
                <div key={t} className="row">
                  <i style={{ background: colors[i % 5] }} />
                  {t}
                  <b className="push">{counts[i]}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

export function Dashboard({
  event: e,
  go,
  open,
}: {
  event: EventData;
  go: (s: string) => void;
  open: (p: Project) => void;
}) {
  const approvals = e.people.filter((p) => p.status === 'Pending');
  const cases = e.projects
    .filter((p) => ['Pending', 'Flagged'].includes(p.review))
    .sort((a, b) => Number(b.review === 'Flagged') - Number(a.review === 'Flagged'));
  const awaiting = e.projects.filter((p) => p.review === 'Cleared' && !p.points.length);
  const draft = e.phase === 'Draft',
    published = e.phase === 'Published',
    judging = e.phase === 'Judging';
  const current = draft ? 0 : published ? 4 : judging ? 3 : e.projects.length ? 2 : 1;
  const task = draft
    ? [
        'Prepare for registration',
        'Review dates, tracks and rules, then open registration.',
        'Check event setup',
        'Configuration',
      ]
    : published
      ? [
          'Results are live',
          'Verify the winners and check which certificates have been issued.',
          'View certificates',
          'Certificates',
        ]
      : approvals.length && !judging
        ? [
            'Review ' + approvals.length + ' application' + (approvals.length === 1 ? '' : 's'),
            'Builders need approval before they can form a team.',
            'Review applications',
            'Registrations',
          ]
        : cases.length
          ? [
              cases.length === 1
                ? 'One project needs review'
                : cases.length + ' projects need review',
              'Check the evidence and clear eligible entries for judging. Flagged projects appear first.',
              'Review projects',
              'Integrity',
            ]
          : judging
            ? awaiting.length
              ? [
                  'Check judge progress',
                  awaiting.length +
                    ' projects still need scores. Check assignments before publishing results.',
                  'Open judging',
                  'Judging',
                ]
              : [
                  'Review the rankings',
                  'Confirm the standings before sharing them with teams.',
                  'View results',
                  'Results',
                ]
            : e.projects.length
              ? [
                  'Check judging assignments',
                  'Review the panel for each project before closing submissions.',
                  'Review assignments',
                  'Judging',
                ]
              : [
                  'Registration is open',
                  'Check who has registered and where teams need help.',
                  'View registrations',
                  'Registrations',
                ];
  const date = (s: string) =>
    new Date(s + 'T12:00:00').toLocaleDateString('en-US', { dateStyle: 'medium' });
  const queue = cases.length ? cases : awaiting;
  return (
    <EventDesk
      go={go}
      current={current}
      dates={[date(e.date), date(e.end)]}
      totals={[e.people.length, e.teams.length, e.projects.length]}
      task={{
        label: published ? 'After the event' : 'Up next',
        title: task[0],
        detail: task[1],
        cta: task[2],
        act: () => go(task[3]),
        variant: current,
      }}
    >
      {published || draft || !queue.length ? (
        <WorkList
          title={draft ? 'Launch checklist' : published ? 'Wrap up' : 'Event operations'}
          items={(draft
            ? [
                ['Tracks', 'Add project categories'],
                ['Rules', 'Check submission requirements'],
              ]
            : published
              ? [
                  ['Results', 'Review final rankings'],
                  ['Announcements', 'Share the outcome'],
                ]
              : [
                  ['Teams', 'Check the team roster'],
                  ['Judges', 'Set up your panel'],
                  ['Announcements', 'Send an event update'],
                ]
          ).map(([name, info]) => ({ name, info, act: () => go(name) }))}
        />
      ) : (
        <WorkList
          title={cases.length ? 'Review queue' : 'Awaiting scores'}
          more={{ title: 'All submissions', act: () => go('Submissions') }}
          items={queue.slice(0, 3).map((p) => ({
            name: p.title,
            info: p.team + ' · ' + (cases.length ? p.review : p.judge || 'No judge'),
            act: () => open(p),
          }))}
        />
      )}
    </EventDesk>
  );
}
