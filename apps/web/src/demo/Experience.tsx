'use client';
import React, { useEffect, useState, useRef } from 'react';
import {
  LayoutGrid,
  Trophy,
  Users,
  Boxes,
  FolderGit2,
  ShieldCheck,
  Scale,
  BarChart3,
  Megaphone,
  Settings,
  Bell,
  Search,
  ArrowRight,
  ChevronDown,
  ChevronsUpDown,
  Plus,
  Menu,
  X,
  Building2,
  History,
  Medal,
  UserRound,
  SlidersHorizontal,
  BookOpen,
  GitBranch,
  ClipboardList,
  Layers,
  Compass,
  ArrowUpRight,
  Check,
  PanelLeft,
  Download,
  FileBadge,
} from 'lucide-react';
import {
  initial,
  roles,
  names,
  criteria,
  weights,
  score,
  emptyEvent,
  Project,
  EventData,
  Data,
} from './model';
import { Dashboard, Metrics, Projects, Brand, Avatar, Status } from './dashboard';
import './demo.css';
import './stride.css';
import './desk.css';
import { Focus, WorkList } from './Focus';
import { Landing } from './Landing';
import {
  reviews,
  evaluation,
  summarize,
  standings,
  rating,
  due,
  lookup,
  certificateId,
  inspect,
  exportRows,
} from './workflows';

const icons = {
  Overview: LayoutGrid,
  Hackathons: Trophy,
  Discover: Compass,
  Organizations: Building2,
  Registrations: ClipboardList,
  Teams: Boxes,
  Submissions: FolderGit2,
  Integrity: ShieldCheck,
  Judges: Users,
  Judging: Scale,
  Results: Medal,
  Analytics: BarChart3,
  Announcements: Megaphone,
  'Audit log': History,
  Certificates: FileBadge,
  Configuration: SlidersHorizontal,
  Rules: BookOpen,
  Tracks: Layers,
  Workspace: LayoutGrid,
  Repositories: GitBranch,
  Leaderboard: Trophy,
  Users: Users,
  Settings: Settings,
  Profile: UserRound,
  Notifications: Bell,
};
type Page = keyof typeof icons;
const nav: Page[][] = [
  [
    'Overview',
    'Hackathons',
    'Organizations',
    'Analytics',
    'Registrations',
    'Teams',
    'Submissions',
    'Integrity',
    'Judges',
    'Judging',
    'Results',
    'Certificates',
    'Announcements',
    'Tracks',
    'Rules',
    'Configuration',
    'Audit log',
  ],
  [
    'Workspace',
    'Discover',
    'Teams',
    'Repositories',
    'Submissions',
    'Rules',
    'Tracks',
    'Announcements',
    'Leaderboard',
    'Certificates',
  ],
  ['Overview', 'Hackathons', 'Judging', 'Rules', 'Tracks', 'Announcements', 'Leaderboard'],
  ['Overview', 'Users', 'Organizations', 'Hackathons', 'Analytics', 'Audit log'],
];
const key = 'almosthack-demo-v1';
const slug = (s: string) => s.toLowerCase().replaceAll(' ', '-');
const pretty = (s: string) =>
  new Date(s + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
const field = (label: string, v = '', type = 'text', required = true) => (
  <label>
    {label}
    <input
      name={label}
      type={type}
      required={required}
      defaultValue={v}
      maxLength={100}
      pattern={type === 'text' ? '.*\\S.*' : undefined}
    />
  </label>
);
const long = (label: string, v = '') => (
  <label>
    {label}
    <textarea name={label} defaultValue={v} required maxLength={900} />
  </label>
);
function choice(label: string, values: string[], v?: string) {
  return (
    <label>
      {label}
      <select name={label} defaultValue={v} required>
        {values.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Modal({
  children,
  close,
  title,
}: {
  children: React.ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(a) => {
        if (a.target === ref.current) close();
      }}
    >
      <div>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" className="push" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export default function Experience({
  landing = false,
  offline = false,
}: {
  landing?: boolean;
  offline?: boolean;
}) {
  const [d, set] = useState(initial),
    [ready, boot] = useState(false),
    [page, show] = useState<Page>('Overview'),
    [home, front] = useState(landing),
    [menu, toggle] = useState(false),
    [collapsed, collapse] = useState(false),
    [modal, pop] = useState(''),
    [focus, select] = useState(''),
    [query, search] = useState(''),
    [filter, find] = useState(''),
    [limit, more] = useState(12),
    [notice, tell] = useState(''),
    [error, fail] = useState('');
  const { role: r } = d,
    e = d.events[d.index],
    me = d.profiles[r],
    org = r === 0,
    hacker = r === 1,
    judge = r === 2,
    admin = r === 3,
    open = e.phase === 'Open',
    published = e.phase === 'Published',
    locked = d.suspended.includes(names[r]);
  const allowed = [...nav[r], 'Profile', 'Settings', 'Notifications'] as Page[];
  const participant = e.people.find((p) => p.name === names[1]),
    team = participant?.team || '',
    mine = e.projects.find((p) => p.team === team),
    selected = e.projects.find((p) => p.team === focus),
    activeJudge = e.activeJudge || names[2],
    assigned = e.projects.filter((p) => evaluation(p, activeJudge));
  const ranked = standings(e);
  const pending = e.projects.filter(
    (p) => p.review !== 'Rejected' && (!p.points.length || p.review !== 'Cleared')
  );
  const mineScored = (p: Project) => !!evaluation(p, activeJudge)?.points.length;
  const judgeControl = judge && e.judges.length > 0 && (
    <label className="row">
      Review as
      <select
        value={activeJudge}
        onChange={(a) => {
          const id = a.target.value;
          commit(
            'Viewing ' + id,
            (v) => {
              v.activeJudge = id;
            },
            undefined,
            false
          );
        }}
      >
        {Array.from(new Set([names[2], ...e.judges])).map((j) => (
          <option key={j}>{j}</option>
        ))}
      </select>
    </label>
  );
  const canApprove =
    e.phase === 'Judging' &&
    ranked.length > 0 &&
    e.projects.every((p) => p.review === 'Rejected' || (p.review === 'Cleared' && p.points.length));
  const close = React.useCallback(() => {
    pop('');
    fail('');
    search('');
  }, []);
  function dialog(s: string, id = '') {
    select(id);
    fail('');
    search('');
    pop(s);
    toggle(false);
  }
  const navigate = React.useCallback(
    (p: string) => {
      show(p as Page);
      toggle(false);
      find('');
      more(12);
      close();
      window.scrollTo(0, 0);
    },
    [close]
  );
  function go(p: string, role = r, index = d.index) {
    const hash = '#/' + role + '/' + index + '/' + slug(p);
    if (location.hash === hash) navigate(p);
    else location.hash = hash;
  }
  useEffect(() => {
    let saved = initial();
    try {
      saved = JSON.parse(localStorage.getItem(key) || 'null') || saved;
    } catch {
      tell('Storage unavailable. Changes last until refresh.');
    }
    set(saved);
    function route() {
      const [, role, id, name] = location.hash.split('/');
      if (!role && landing) {
        front(true);
        close();
        return;
      }
      front(false);
      const i = nav[+role] ? +role : saved.role;
      const p =
        [...nav[i], 'Settings', 'Profile', 'Notifications'].find((s) => slug(s) === name) ||
        nav[i][0];
      set((old) => ({
        ...old,
        role: i,
        index: old.events[+id]
          ? (i === 1 || i === 2) && old.events[+id].phase === 'Draft'
            ? 0
            : +id
          : old.index,
      }));
      navigate(p);
    }
    route();
    boot(true);
    const shortcut = (a: KeyboardEvent) => {
      if ((a.ctrlKey || a.metaKey) && a.key.toLowerCase() === 'k') {
        a.preventDefault();
        dialog('Search');
      }
      if (a.key === 'Escape') toggle(false);
    };
    window.addEventListener('hashchange', route);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('hashchange', route);
      window.removeEventListener('keydown', shortcut);
    };
  }, [landing, close, navigate]);
  useEffect(() => {
    if (ready && !home)
      try {
        localStorage.setItem(key, JSON.stringify(d));
      } catch {
        tell('Changes are in memory only.');
      }
  }, [ready, d, home]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => tell(''), 3000);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    if (!ready || home) return;
    const tick = () => set((old) => due(old, Date.now()));
    tick();
    const timer = setInterval(tick, 5000);
    return () => clearInterval(timer);
  }, [ready, home]);
  function commit(
    message: string,
    fn: (v: EventData, data: Data) => void,
    next?: Page,
    audit = true
  ) {
    const copy = structuredClone(d),
      v = copy.events[d.index];
    fn(v, copy);
    if (audit)
      v.log.unshift(
        message + ' · ' + (judge ? activeJudge : me.name) + ' · ' + new Date().toLocaleString()
      );
    set(copy);
    close();
    tell(message);
    if (next) go(next);
  }
  function update(p: Project, patch: Partial<Project>, msg: string) {
    commit(msg + ' · ' + p.title, (v) => {
      Object.assign(
        v.projects.find((x) => x.team === p.team)!,
        patch
      );
      if (!published) v.approved = false;
    });
  }
  function project(p: Project) {
    dialog('Project details', p.team);
  }
  function enter(i = 0, page = nav[i][0] as string) {
    if (offline) go(page, i, 0);
    else location.href = '/demo#/' + i + '/0/' + slug(page);
  }
  if (home) return <Landing enter={enter} offline={offline} />;
  const act = (text: string, click: () => void, primary = false, disabled = false) => (
    <button disabled={disabled} className={primary ? 'btn primary' : 'btn'} onClick={click}>
      {text}
    </button>
  );
  const action = (text: string, id = '', primary = true) =>
    act(text, () => dialog(text, id), primary);
  const card = (title: string, body: React.ReactNode, extra?: React.ReactNode) => (
    <section className="panel">
      <div className="row">
        <h3>{title}</h3>
        <div className="push row">{extra}</div>
      </div>
      {body}
    </section>
  );
  const line = (title: string, sub: string, extra?: React.ReactNode, i = 0) => (
    <div key={title + i} className="item row">
      <Avatar name={title} i={i} />
      <div>
        <h4>{title}</h4>
        <p>{sub}</p>
      </div>
      <div className="push row wrap">{extra}</div>
    </div>
  );
  const blank = (text: string, button?: React.ReactNode) => (
    <div className="empty">
      {text}
      {button}
    </div>
  );
  const form = (
    fields: React.ReactNode,
    label: string,
    submit: (get: (s: string) => string) => void
  ) => (
    <form
      onSubmit={(a) => {
        a.preventDefault();
        fail('');
        const data = new FormData(a.currentTarget);
        submit((s) => String(data.get(s) || '').trim());
      }}
    >
      {fields}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary">
        {label}
        <ArrowRight />
      </button>
    </form>
  );
  const matches = (s: string) => s.toLowerCase().includes(filter.toLowerCase());
  function list<T>(items: T[], render: (p: T, i: number) => React.ReactNode) {
    return (
      <>
        <input
          type="search"
          className="filter"
          aria-label={'Search ' + page}
          placeholder={'Search ' + page.toLowerCase() + '…'}
          value={filter}
          onChange={(a) => {
            find(a.target.value);
            more(12);
          }}
        />
        {items.length ? items.slice(0, limit).map(render) : blank('No matching records.')}
        {items.length > limit && act('Show more', () => more(limit + 20))}
      </>
    );
  }
  const registration = participant ? (
    <Status value={participant.status} />
  ) : open ? (
    action('Register')
  ) : null;
  const nextStep = !participant
    ? 'Discover'
    : !team
      ? 'Teams'
      : !e.repo
        ? 'Repositories'
        : !mine
          ? 'Submissions'
          : 'Leaderboard';
  const manage = org && !published;
  const settings = (
    <>
      {field('Event name', e.name)}
      {choice('Organization', d.orgs, e.org)}
      {field('Start date', e.date, 'date')}
      {field('End date', e.end, 'date')}
    </>
  );

  const selectEvent = (i: number) => go(nav[r][0], r, i);
  const news = e.news;
  function content(): React.ReactNode {
    switch (page) {
      case 'Overview':
        if (org) return <Dashboard event={e} go={go} open={project} />;
        if (admin)
          return (
            <div className="personalDesk">
              <Focus
                label="Administration"
                title="Workspace access"
                detail={
                  d.suspended.length
                    ? d.suspended.length +
                      ' suspended accounts. Review access before restoring a user.'
                    : 'Review account access and manage the organizations hosting events.'
                }
                cta="Manage users"
                act={() => go('Users')}
                variant={3}
              />
              <WorkList
                title="Events"
                more={{ title: 'Organizations', act: () => go('Organizations') }}
                items={d.events.map((v, i) => ({
                  name: v.name,
                  info: v.org + ' · ' + v.phase,
                  act: () => go('Analytics', r, i),
                }))}
              />
            </div>
          );
        {
          const queue = assigned.filter(
            (p) => !mineScored(p) && p.review === 'Cleared' && !published
          );
          return (
            <div className="personalDesk">
              <Focus
                label={activeJudge + ' · Judging'}
                title={queue.length ? 'Review ' + queue[0].title : 'No reviews waiting'}
                detail={
                  queue.length
                    ? queue.length + ' ready to review. Read the project and score each criterion.'
                    : 'Check your assignment history and submitted feedback.'
                }
                cta={queue.length ? 'Open project' : 'View queue'}
                act={() => (queue.length ? project(queue[0]) : go('Judging'))}
                variant={2}
              />
              <WorkList
                title="Your assignments"
                more={{ title: 'View queue', act: () => go('Judging') }}
                items={queue
                  .slice(0, 4)
                  .map((p) => ({ name: p.title, info: p.track, act: () => project(p) }))}
              />
              <details className="moduleMap">
                <summary>Scoring rubric</summary>
                {rubric}
              </details>
            </div>
          );
        }
      case 'Workspace':
        if (participant && participant.status !== 'Accepted')
          return card(
            'Registration',
            line(
              e.name,
              participant.status === 'Pending'
                ? 'Awaiting organizer approval.'
                : 'Your registration was declined.',
              <Status value={participant.status} />
            )
          );
        return (
          <div className="personalDesk">
            <Focus
              label={e.name}
              title={
                published
                  ? 'Results are live'
                  : !open
                    ? 'Submissions are closed'
                    : mine
                      ? 'Submission received'
                      : !participant
                        ? 'Register for the event'
                        : !team
                          ? 'Choose a team'
                          : !e.repo
                            ? 'Link a GitHub repository'
                            : 'Submit your project'
              }
              detail={
                published
                  ? 'See the published standings and feedback.'
                  : !open
                    ? 'Check announcements while the judges finish their reviews.'
                    : mine?.title || 'Complete your entry by ' + pretty(e.end) + '.'
              }
              cta={
                published
                  ? 'View leaderboard'
                  : !open
                    ? 'Read updates'
                    : mine
                      ? 'View project'
                      : 'Continue'
              }
              act={() =>
                published
                  ? go('Leaderboard')
                  : !open
                    ? go('Announcements')
                    : mine
                      ? project(mine)
                      : go(nextStep)
              }
              variant={1}
            />
            <WorkList
              title="Entry checklist"
              items={['Registration', 'Team', 'Repository', 'Project'].map((name, i) => {
                const info = [participant?.status, team, e.repo, mine?.title][i];
                return {
                  name,
                  info: info || 'Not started',
                  done: !!info,
                  act: () => go(['Discover', 'Teams', 'Repositories', 'Submissions'][i]),
                };
              })}
            />
            <details className="moduleMap">
              <summary>Event announcements</summary>
              {announcements}
            </details>
          </div>
        );
      case 'Discover':
      case 'Hackathons':
        return card(
          'All hackathons',
          d.events.map((v, i) =>
            !org && !admin && v.phase === 'Draft'
              ? null
              : line(
                  v.name,
                  v.org + ' · ' + pretty(v.date),
                  <>
                    <Status value={v.phase} />
                    {act('Open event', () => selectEvent(i))}
                    {hacker &&
                      v.phase === 'Open' &&
                      !v.people.some((p) => p.name === names[1]) &&
                      action('Register', String(i))}
                  </>,
                  i
                )
          ),
          org && action('New hackathon')
        );
      case 'Organizations':
        return card(
          'Organizations',
          d.orgs.map((o, i) =>
            line(
              o,
              d.events.filter((v) => v.org === o).length + ' events',
              action('View organization', o, false),
              i
            )
          ),
          action('New organization')
        );
      case 'Analytics':
        return (
          <>
            <Metrics event={e} go={admin ? () => go('Hackathons') : go} />
            {card(
              'Conversion',
              e.tracks.map((t, i) =>
                line(
                  t,
                  'Projects scored',
                  e.projects.filter((p) => p.track === t && p.points.length).length +
                    ' / ' +
                    e.projects.filter((p) => p.track === t).length,
                  i
                )
              )
            )}
          </>
        );
      case 'Registrations':
        return card(
          'Participant directory',
          list(
            e.people
              .filter((p) => matches(p.name + p.team))
              .sort((a, b) => Number(b.status === 'Pending') - Number(a.status === 'Pending')),
            (p, i) =>
              line(
                p.name,
                p.team || 'No team',
                <>
                  <Status value={p.status} />
                  {open && !p.team && (
                    <>
                      {p.status === 'Pending' &&
                        act('Decline', () =>
                          commit('Declined ' + p.name, (v) => {
                            v.people.find((a) => a.name === p.name)!.status = 'Rejected';
                          })
                        )}
                      {act(p.status === 'Accepted' ? 'Reject' : 'Accept', () =>
                        commit('Registration updated · ' + p.name, (v) => {
                          v.people.find((a) => a.name === p.name)!.status =
                            p.status === 'Accepted' ? 'Rejected' : 'Accepted';
                        })
                      )}
                    </>
                  )}
                </>,
                i
              )
          ),
          act('Export CSV', () =>
            exportRows('registrations', [
              ['Name', 'Team', 'Status'],
              ...e.people.map((p) => [p.name, p.team, p.status]),
            ])
          )
        );
      case 'Teams':
        return hacker && participant?.status !== 'Accepted' ? (
          blank('Register before choosing a team.', registration)
        ) : (
          <>
            {team &&
              hacker &&
              card(
                'Your team',
                line(
                  team,
                  e.people
                    .filter((p) => p.team === team)
                    .map((p) => p.name)
                    .join(', '),
                  !mine &&
                    open &&
                    act('Leave team', () =>
                      commit('Left team', (v) => {
                        v.people.find((p) => p.name === names[1])!.team = '';
                        v.repo = '';
                        v.draft = '';
                        v.summary = '';
                        v.source = '';
                        v.link = '';
                        v.invitations = v.invitations?.filter((x) => x.team !== team);
                        if (!v.people.some((p) => p.team === team))
                          v.teams = v.teams.filter((t) => t !== team);
                      })
                    )
                )
              )}
            {hacker &&
              team &&
              open &&
              !mine &&
              card(
                'Team invitations',
                e.invitations?.some((a) => a.team === team)
                  ? e.invitations
                      .filter((a) => a.team === team)
                      .map((a, i) =>
                        line(
                          a.name,
                          a.status,
                          a.status === 'Pending' &&
                            act('Respond as invitee', () => dialog('Invitation', a.name)),
                          i
                        )
                      )
                  : blank('Invite a registered builder to your team.'),
                action('Invite member')
              )}
            {card(
              'Team directory',
              list(e.teams.filter(matches), (t, i) => {
                const members = e.people.filter((p) => p.team === t && p.status === 'Accepted');
                return line(
                  t,
                  members.length + '/4 members',
                  <>
                    {action('Members', t, false)}
                    {hacker &&
                      !team &&
                      open &&
                      members.length < 4 &&
                      !e.projects.some((p) => p.team === t) &&
                      act('Join', () =>
                        commit(
                          'Joined ' + t,
                          (v) => {
                            v.people.find((p) => p.name === names[1])!.team = t;
                          },
                          'Workspace'
                        )
                      )}
                  </>,
                  i
                );
              }),
              hacker && !team && open && action('Create team')
            )}
          </>
        );
      case 'Repositories':
        return card(
          'GitHub connection',
          !team ? (
            blank(
              'Choose your team first.',
              act('Teams', () => go('Teams'))
            )
          ) : (
            <>
              {line(
                e.repo || 'No repository linked',
                team + ' · Simulated connection. No GitHub access required.',
                open && !mine && action(e.repo ? 'Change repository' : 'Connect repository')
              )}
              {e.repo && (
                <>
                  {line('main · 6b7a82c', 'Demo snapshot · Add project documentation')}
                  {line('main · 23ac1ae', 'Demo snapshot · Implement project prototype')}
                </>
              )}
            </>
          )
        );
      case 'Submissions':
        if (hacker)
          return card(
            'Team submission',
            mine ? (
              <Projects items={[mine]} open={project} />
            ) : !open ? (
              blank('Submissions are closed.')
            ) : !e.repo ? (
              blank(
                'Connect a repository first.',
                act('Repositories', () => go('Repositories'))
              )
            ) : (
              line(e.draft || 'New project', e.repo, action('Edit submission'))
            )
          );
        return card('All projects', projectList(e.projects));
      case 'Integrity':
        return card(
          'Integrity reviews',
          <>
            <p>
              Compare repository URLs and supplied code samples. Overlap of 60% or more triggers
              manual review. No remote files are fetched.
            </p>
            {projectList(
              [...e.projects].sort(
                (a, b) =>
                  ['Flagged', 'Pending', 'Cleared', 'Rejected'].indexOf(a.review) -
                  ['Flagged', 'Pending', 'Cleared', 'Rejected'].indexOf(b.review)
              )
            )}
          </>
        );
      case 'Judges':
        return card(
          'Judging panel',
          e.judges.map((j, i) =>
            line(
              j,
              e.projects.filter((p) => evaluation(p, j)).length + ' assignments',
              manage && action('Assign project', j, false),
              i
            )
          ),
          manage && action('Add judge')
        );
      case 'Judging':
        return (
          <>
            {rubric}
            {card(
              judge ? 'My assignments' : 'Project evaluations',
              projectList(judge ? assigned : e.projects)
            )}
          </>
        );
      case 'Leaderboard':
      case 'Results':
        return !org && !published
          ? blank('The organizer has not published results yet.')
          : card(
              published ? 'Final standings' : 'Provisional standings',
              <>
                {org && !published && (
                  <p>
                    {open
                      ? 'Close submissions in Configuration to finalize the event.'
                      : canApprove
                        ? 'All eligible projects have scores.'
                        : 'Resolve integrity reviews and score every eligible project.'}
                  </p>
                )}
                {org && !published && pending.length > 0 && (
                  <details>
                    <summary>{pending.length} projects blocking publication</summary>
                    {pending.map((p, i) =>
                      line(
                        p.title,
                        p.review !== 'Cleared'
                          ? p.review
                          : reviews(p)
                              .filter((row) => !row.points.length)
                              .map((row) => row.judge)
                              .join(', '),
                        act('Inspect', () => project(p)),
                        i
                      )
                    )}
                  </details>
                )}
                <p>
                  Scores average all assigned reviews. Ties use innovation, execution, then project
                  name.
                </p>
                <Projects items={ranked} open={project} ranking />
                {ranked.length > 0 &&
                  act('Export standings', () =>
                    exportRows('standings', [
                      ['Rank', 'Team', 'Title', 'Track', 'Score', 'Award'],
                      ...ranked.map((p, i) => [
                        i + 1,
                        p.team,
                        p.title,
                        p.track,
                        score(p).toFixed(2),
                        p.award,
                      ]),
                    ])
                  )}
              </>,
              org &&
                !published &&
                act(
                  e.approved ? 'Publish results' : 'Approve rankings',
                  () => dialog(e.approved ? 'Publish results' : 'Approve rankings'),
                  true,
                  !canApprove
                )
            );
      case 'Certificates':
        return (
          <>
            {card(
              'Certificate verification',
              <p>Look up an ID in the saved demo on this device.</p>,
              action('Verify certificate')
            )}
            {card(
              'Achievement certificates',
              !published
                ? blank('Certificates unlock when results are published.')
                : list(
                    ranked.filter((p) => (org || p.mine) && matches(p.title + p.team)),
                    (p, i) =>
                      line(
                        p.title,
                        p.team,
                        <>
                          <Status value={p.revoked ? 'Revoked' : 'Active'} />
                          {!p.revoked && action('View certificate', p.team, false)}
                          {org &&
                            act(p.revoked ? 'Restore' : 'Revoke', () =>
                              dialog(p.revoked ? 'Restore' : 'Revoke', p.team)
                            )}
                        </>,
                        i
                      )
                  )
            )}
          </>
        );
      case 'Announcements':
        return (
          <>
            {announcements}
            {org &&
              card(
                'Scheduled announcements',
                e.pendingNews?.length
                  ? e.pendingNews.map((a, i) =>
                      line(
                        a.text,
                        new Date(a.at).toLocaleString(),
                        act('Cancel', () =>
                          commit('Announcement cancelled', (v) => v.pendingNews?.splice(i, 1))
                        ),
                        i
                      )
                    )
                  : blank('No upcoming announcements.'),
                action('Schedule')
              )}
          </>
        );
      case 'Notifications':
        return (
          <>
            {announcements}
            {card(
              'Your updates',
              <>
                {hacker && participant && line('Registration', participant.status)}
                {hacker &&
                  mine &&
                  line(
                    mine.title,
                    mine.review,
                    act('Open', () => project(mine))
                  )}
                {judge &&
                  assigned.map((a, i) =>
                    line(
                      a.title,
                      mineScored(a) ? 'Scored' : a.review,
                      act('Open', () => project(a)),
                      i
                    )
                  )}
                {org &&
                  pending.map((a, i) =>
                    line(
                      a.title,
                      a.review,
                      act('Open', () => project(a)),
                      i
                    )
                  )}
                {published &&
                  line(
                    'Results published',
                    e.name,
                    act('View results', () =>
                      go(org ? 'Results' : admin ? 'Analytics' : 'Leaderboard')
                    )
                  )}
                {!published && !participant && !judge && !org && <p>No personal updates.</p>}
              </>
            )}
          </>
        );
      case 'Audit log':
        return card(
          'Event history',
          list(e.log.filter(matches), (s, i) => line(s, 'Entry #' + (e.log.length - i), null, i))
        );
      case 'Users':
        return card(
          'Demo accounts',
          d.profiles.map((u, i) =>
            line(
              u.name,
              roles[i],
              <>
                <Status value={d.suspended.includes(names[i]) ? 'Suspended' : 'Active'} />
                {i !== 3 &&
                  act(d.suspended.includes(names[i]) ? 'Reactivate' : 'Suspend', () =>
                    commit('Account status changed · ' + u.name, (_, data) => {
                      data.suspended = data.suspended.includes(names[i])
                        ? data.suspended.filter((n) => n !== names[i])
                        : [...data.suspended, names[i]];
                    })
                  )}
              </>,
              i
            )
          )
        );
      case 'Rules':
        return (
          <>
            {card('Event rules', <p>{e.rules}</p>, manage && action('Edit rules'))}
            {rubric}
          </>
        );
      case 'Tracks':
        return card(
          'Challenge tracks',
          e.tracks.map((t, i) =>
            line(
              t,
              e.projects.filter((p) => p.track === t).length + ' submissions',
              action('Explore track', t, false),
              i
            )
          ),
          manage && action('Add track')
        );
      case 'Configuration':
        return (
          <>
            {card(
              'Registration policy',
              line(
                'Organizer approval',
                e.requireApproval
                  ? 'Review each new registration'
                  : 'Automatically accept registrations',
                (open || e.phase === 'Draft') &&
                  act(e.requireApproval ? 'Use automatic approval' : 'Require approval', () =>
                    commit('Registration policy changed', (v) => {
                      v.requireApproval = !v.requireApproval;
                    })
                  )
              )
            )}
            {card(
              'Event lifecycle',
              <p>
                {pretty(e.date)} – {pretty(e.end)} · {e.phase}
              </p>,
              e.phase === 'Draft'
                ? action('Open registration')
                : open
                  ? action('Close submissions')
                  : act('View results', () => go('Results'))
            )}
            {card('Event details', line(e.name, e.org, manage && action('Edit event')))}
            {card(
              'Program',
              <>
                {line(
                  'Rules',
                  e.rules,
                  act('Rules', () => go('Rules'))
                )}
                {line(
                  'Tracks',
                  e.tracks.join(', '),
                  act('Tracks', () => go('Tracks'))
                )}
              </>
            )}
          </>
        );
      case 'Profile':
      case 'Settings':
        return (
          <>
            {card('Personal profile', line(me.name, me.bio, action('Edit profile')))}
            {card(
              'Preferences',
              line(
                'Announcement badges',
                me.alerts ? 'Enabled' : 'Disabled',
                act(me.alerts ? 'Disable' : 'Enable', () =>
                  commit(
                    'Preferences saved',
                    (_, data) => {
                      data.profiles[r].alerts = !me.alerts;
                    },
                    undefined,
                    false
                  )
                )
              )
            )}
            {card(
              'Demo controls',
              <>
                {line('Switch perspective', roles[r], action('Switch role', '', false))}
                {line(
                  'Restore sample data',
                  'Removes local demo changes across all roles.',
                  action('Reset demo', '', false)
                )}
                {line(
                  'Leave workspace',
                  'Your demo progress stays on this device.',
                  act('Landing page', exit)
                )}
              </>
            )}
          </>
        );
    }
  }

  function projectList(items: Project[]) {
    return list(
      items.filter((p) => matches(p.title + p.team + p.review + p.judge)),
      (p, i) =>
        line(
          p.title,
          p.team +
            ' · ' +
            p.track +
            ' · ' +
            reviews(p)
              .map((a) => a.judge)
              .join(', '),
          <>
            <Status value={(judge ? mineScored(p) : p.points.length) ? 'Scored' : p.review} />
            {act('Review', () => project(p))}
          </>,
          i
        )
    );
  }
  const rubric = card(
    'Judging rubric',
    <div className="summary">
      {criteria.map((x, i) => (
        <div key={x}>
          <strong>{weights[i]}%</strong>
          {x}
        </div>
      ))}
    </div>
  );
  const announcements = card(
    'Announcements',
    news.length
      ? news.map((n, i) => line(n, e.name, i === 0 ? 'Latest' : '', i))
      : blank('No updates yet.'),
    org
      ? action('New announcement')
      : act('Mark read', () =>
          commit(
            'Marked as read',
            (_, data) => {
              data.read[d.index * 4 + r] = news.length;
            },
            undefined,
            false
          )
        )
  );
  function exit() {
    if (offline) {
      location.hash = '';
      front(true);
      close();
    } else location.href = '/';
  }
  function body() {
    const p = selected;
    const myReview = p && evaluation(p, activeJudge);
    const add = (
      name: string,
      items: string[],
      fn: (v: EventData, data: Data, n: string) => void
    ) =>
      form(field(name), 'Save', (get) => {
        const n = get(name);
        if (items.some((t) => t.toLowerCase() === n.toLowerCase()))
          return fail('This name is already in use.');
        commit('Added ' + n, (v, data) => fn(v, data, n));
      });
    const confirm = (text: string, label: string, fn: () => void) => (
      <>
        <p>{text}</p>
        {act(label, fn, true)}
      </>
    );
    switch (modal) {
      case 'Demo tour':
        return (
          <>
            <p>
              Follow the event lifecycle using three sample events. Reset from Settings to rehearse
              again.
            </p>
            {(
              [
                [
                  'Organizer overview',
                  'Check the review queue and event timeline.',
                  0,
                  'Overview',
                  0,
                ],
                [
                  'Join a hackathon',
                  'Register, create a team and submit a project.',
                  1,
                  'Workspace',
                  0,
                ],
                ['Review integrity', 'Inspect flags and clear submissions.', 0, 'Integrity', 0],
                [
                  'Score a project',
                  'Open Orbit AI in Code for Good and submit a score.',
                  2,
                  'Judging',
                  1,
                ],
                ['Publish results', 'Approve rankings and release the results.', 0, 'Results', 1],
                [
                  'See the outcome',
                  'Select a project to see its score breakdown.',
                  1,
                  'Leaderboard',
                  2,
                ],
                [
                  'Print a certificate',
                  'Preview a certificate from Hack the City.',
                  1,
                  'Certificates',
                  2,
                ],
                ['Manage accounts', 'Inspect platform access.', 3, 'Users', 0],
              ] as const
            ).map(([title, sub, role, destination, id], i) =>
              line(
                title,
                sub,
                act('Open', () => go(destination, role, id)),
                i
              )
            )}
          </>
        );
      case 'Switch role':
        return (
          <>
            {roles.map((x, i) =>
              line(
                x,
                d.profiles[i].name,
                act(
                  'Switch',
                  () => go(nav[i][0], i, e.phase === 'Draft' && (i === 1 || i === 2) ? 0 : d.index),
                  i === r
                ),
                i
              )
            )}
          </>
        );
      case 'Search':
      case 'Switch event':
        return (
          <>
            <input
              autoFocus
              placeholder="Search events and pages…"
              value={query}
              onChange={(a) => search(a.target.value)}
            />
            {d.events.map((v, i) =>
              v.name.toLowerCase().includes(query.toLowerCase()) &&
              (v.phase !== 'Draft' || org || admin) ? (
                <button key={i} className="item row" onClick={() => selectEvent(i)}>
                  <Trophy />
                  {v.name}
                  <Status value={v.phase} />
                </button>
              ) : null
            )}
            {modal === 'Search' &&
              allowed
                .filter((n) => n.toLowerCase().includes(query.toLowerCase()))
                .map((n) => (
                  <button className="item row" key={n} onClick={() => go(n)}>
                    {n}
                    <ArrowRight className="push" />
                  </button>
                ))}
          </>
        );
      case 'New organization':
        return add('Organization name', d.orgs, (_, data, n) => data.orgs.push(n));
      case 'View organization':
        return (
          <>
            {d.events.map((v, i) =>
              v.org === focus
                ? line(
                    v.name,
                    v.phase,
                    act('Open', () => selectEvent(i)),
                    i
                  )
                : null
            )}
            {org && action('New hackathon', focus)}
          </>
        );
      case 'New hackathon':
      case 'Edit event':
        return form(
          modal === 'Edit event' ? (
            settings
          ) : (
            <>
              {field('Event name')}
              {choice('Organization', d.orgs, focus || e.org)}
              {field('Start date', '', 'date')}
              {field('End date', '', 'date')}
            </>
          ),
          'Save event',
          (get) => {
            const n = get('Event name'),
              o = get('Organization'),
              s = get('Start date'),
              end = get('End date');
            if (end < s) return fail('End date must follow the start date.');
            if (d.events.some((a) => a.name === n && (modal === 'New hackathon' || a !== e)))
              return fail('Choose a unique event name.');
            if (modal === 'New hackathon') {
              set({ ...d, events: [...d.events, emptyEvent(n, o, s, end)] });
              go('Configuration', r, d.events.length);
            } else
              commit('Event updated', (v) => Object.assign(v, { name: n, org: o, date: s, end }));
          }
        );
      case 'Open registration':
        return confirm(
          'Participants will be able to register and submit projects.',
          'Open event',
          () =>
            commit('Registration opened', (v) => {
              v.phase = 'Open';
            })
        );
      case 'Close submissions':
        return confirm(
          'Registration and project editing will close. Judges can continue scoring.',
          'Start judging',
          () =>
            commit(
              'Judging started',
              (v) => {
                v.phase = 'Judging';
              },
              'Judging'
            )
        );
      case 'Edit rules':
        return form(long('Rules', e.rules), 'Save rules', (get) => {
          if (!get('Rules')) return fail('Enter the rules.');
          commit('Rules updated', (v) => {
            v.rules = get('Rules');
          });
        });
      case 'Add track':
        return add('Track name', e.tracks, (v, _, n) => v.tracks.push(n));
      case 'Explore track':
        return (
          <>
            <p>
              {focus} · {e.rules}
            </p>
            {org || published ? (
              <Projects
                items={(published ? ranked : e.projects).filter((a) => a.track === focus)}
                open={project}
              />
            ) : (
              <p>{e.projects.filter((a) => a.track === focus).length} projects submitted</p>
            )}
          </>
        );
      case 'Schedule':
        return form(
          <>
            {long('Message')}
            {field('Publish at', '', 'datetime-local')}
            <p>
              Uses this device’s time. Due items publish while the demo is open or when it next
              opens.
            </p>
          </>,
          'Schedule post',
          (get) => {
            const at = Date.parse(get('Publish at'));
            if (!get('Message') || !Number.isFinite(at) || at <= Date.now())
              return fail('Enter a message and a future date.');
            commit('Announcement scheduled', (v) => {
              (v.pendingNews ??= []).push({ text: get('Message'), at });
            });
          }
        );
      case 'New announcement':
        return form(long('Message'), 'Publish', (get) => {
          if (!get('Message')) return fail('Enter a message.');
          commit('Announcement published', (v) => v.news.unshift(get('Message')));
        });
      case 'Register': {
        const i = focus ? +focus : d.index,
          v = d.events[i];
        return form(
          <>
            <h3>{v.name}</h3>
            <p>{v.rules}</p>
            <label className="row">
              <input required type="checkbox" />I agree to the event rules
            </label>
          </>,
          'Confirm registration',
          () => {
            commit(
              'Registered for ' + v.name,
              (_, data) => {
                data.events[i].people.unshift({
                  name: names[1],
                  team: '',
                  day: 29,
                  status: v.requireApproval ? 'Pending' : 'Accepted',
                });
                data.events[i].log.unshift(me.name + ' registered');
              },
              undefined,
              false
            );
            go(v.requireApproval ? 'Workspace' : 'Teams', r, i);
          }
        );
      }
      case 'Create team':
        return add('Team name', e.teams, (v, _, n) => {
          v.teams.unshift(n);
          v.people.find((a) => a.name === names[1])!.team = n;
        });
      case 'Invite member': {
        const options = e.people
          .filter(
            (a) =>
              !a.team &&
              a.status === 'Accepted' &&
              !e.invitations?.some((i) => i.name === a.name && i.status === 'Pending')
          )
          .map((a) => a.name);
        if (e.people.filter((a) => a.team === team).length >= 4) return blank('This team is full.');
        return options.length
          ? form(choice('Available builder', options), 'Send invitation', (get) =>
              commit('Invited ' + get('Available builder'), (v) => {
                (v.invitations ??= []).unshift({
                  name: get('Available builder'),
                  team,
                  status: 'Pending',
                });
              })
            )
          : blank('No unassigned builders are available.');
      }
      case 'Invitation':
        return (
          <>
            <p>
              {focus}, join {team}?
            </p>
            {['Accept', 'Decline'].map((label) => (
              <div key={label}>
                {act(
                  label,
                  () => {
                    const member = e.people.find((a) => a.name === focus);
                    if (
                      label === 'Accept' &&
                      (!member ||
                        member.status !== 'Accepted' ||
                        member.team ||
                        e.people.filter((a) => a.team === team).length >= 4)
                    )
                      return fail('Member unavailable or team full.');
                    commit('Invitation ' + label.toLowerCase() + 'ed', (v) => {
                      v.invitations!.find(
                        (a) => a.team === team && a.name === focus && a.status === 'Pending'
                      )!.status = label === 'Accept' ? 'Accepted' : 'Declined';
                      if (label === 'Accept') v.people.find((a) => a.name === focus)!.team = team;
                    });
                  },
                  label === 'Accept'
                )}
              </div>
            ))}
            <p role="alert">{error}</p>
          </>
        );
      case 'Members':
        return (
          <>
            {e.people
              .filter((a) => a.team === focus)
              .map((a, i) => line(a.name, a.status, null, i))}
          </>
        );
      case 'Connect repository':
      case 'Change repository':
        return form(
          <>
            <p>Use a sample GitHub URL. This demo never accesses your account.</p>
            {field('Repository', e.repo || 'https://github.com/mirashah/signal')}
          </>,
          'Connect',
          (get) => {
            const repo = get('Repository')
              .replace(/^https?:\/\//, '')
              .replace(/\/$/, '');
            if (!/^github\.com\/[\w-]+\/[\w.-]+$/.test(repo))
              return fail('Use github.com/owner/repository');
            commit(
              'Repository linked',
              (v) => {
                v.repo = repo;
              },
              'Submissions'
            );
          }
        );
      case 'Edit submission':
        return form(
          <>
            {field('Project title', e.draft)}
            {choice('Track', e.tracks, e.track)}
            {long('Description', e.summary)}
            {field('Demo URL', e.link || '', 'url', false)}
            <label>
              Code sample (optional)
              <textarea
                name="Sample"
                maxLength={6000}
                defaultValue={e.source}
                placeholder="Paste public code only. Saved locally for comparison."
              />
            </label>
            {choice('Action', ['Submit for review', 'Save draft'])}
          </>,
          'Save project',
          (get) => {
            const title = get('Project title'),
              track = get('Track'),
              description = get('Description'),
              submit = get('Action') === 'Submit for review';
            if (get('Demo URL') && !/^https:\/\//i.test(get('Demo URL')))
              return fail('Use an HTTPS demo link.');
            if (
              !description ||
              e.projects.some((a) => a.title.toLowerCase() === title.toLowerCase())
            )
              return fail('Use a unique title and enter a description.');
            commit(submit ? 'Submitted ' + title : 'Draft saved', (v) => {
              Object.assign(v, {
                draft: title,
                summary: description,
                track,
                source: get('Sample'),
                link: get('Demo URL'),
              });
              if (submit) {
                if (!v.judges.includes(names[2])) v.judges.unshift(names[2]);
                v.projects.unshift({
                  title,
                  track,
                  description,
                  repo: e.repo,
                  source: v.source,
                  link: v.link,
                  team,
                  mine: true,
                  review: 'Pending',
                  judge: names[2],
                  points: [],
                  feedback: '',
                  award: '',
                  revoked: false,
                });
                Object.assign(v.projects[0], inspect(v, v.projects[0]));
              }
            });
          }
        );
      case 'Withdraw':
        return confirm('Remove the submission and return to your draft?', 'Withdraw project', () =>
          commit('Submission withdrawn', (v) => {
            v.projects = v.projects.filter((a) => !a.mine);
          })
        );
      case 'Add judge':
        return add('Judge name', e.judges, (v, _, n) => v.judges.push(n));
      case 'Assign project': {
        const projects = e.projects.filter((a) => !evaluation(a, focus) && a.review !== 'Rejected');
        return projects.length
          ? form(
              choice(
                'Project',
                projects.map((a) => a.title)
              ),
              'Assign',
              (get) => {
                const target = projects.find((a) => a.title === get('Project'))!;
                update(
                  target,
                  summarize([...reviews(target), { judge: focus, points: [], feedback: '' }]),
                  'Assigned to ' + focus
                );
              }
            )
          : blank('No additional projects to assign.');
      }
      case 'Manage reviewers':
        if (p)
          return (
            <>
              {reviews(p).map((row, i) =>
                line(
                  row.judge,
                  row.points.length ? 'Scored' : 'Awaiting review',
                  reviews(p).length > 1 &&
                    !row.points.length &&
                    act('Remove', () =>
                      update(p, summarize(reviews(p).filter((x) => x !== row)), 'Reviewer removed')
                    ),
                  i
                )
              )}
              {e.judges
                .filter((j) => !evaluation(p, j))
                .map((j, i) =>
                  line(
                    j,
                    'Available',
                    act('Add reviewer', () =>
                      update(
                        p,
                        summarize([...reviews(p), { judge: j, points: [], feedback: '' }]),
                        'Added reviewer ' + j
                      )
                    ),
                    i
                  )
                )}
            </>
          );
        break;
      case 'Project details':
        if (p)
          return (
            <>
              <div className="row">
                <Avatar name={p.title} />
                <h2>{p.title}</h2>
                <Status value={p.review} />
              </div>
              <p>
                {p.team} · {p.track}
              </p>
              <p>{p.description}</p>
              {p.link && (
                <a href={p.link} target="_blank" rel="noreferrer">
                  Open demo <ArrowUpRight />
                </a>
              )}
              {p.source && (org || judge || (p.mine && hacker)) && (
                <details>
                  <summary>Code sample</summary>
                  <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{p.source}</pre>
                </details>
              )}
              <div className="inset">
                <div className="row">
                  <GitBranch />
                  {p.repo}
                </div>
                <p>
                  {p.evidence ||
                    (p.review === 'Flagged'
                      ? 'Sample flag: possible overlap. Check dependencies.'
                      : 'Simulated repository snapshot.')}
                </p>
                {p.note && <p>Decision · {p.note}</p>}
              </div>
              {manage && !reviews(p).some((row) => row.points.length) && (
                <div className="row wrap">
                  {act('Run checks', () => update(p, inspect(e, p), 'Sample comparison complete'))}
                  {action('Review note', focus, false)}
                </div>
              )}
              {org && (
                <>
                  <p>
                    Assigned to{' '}
                    {reviews(p)
                      .map((row) => row.judge)
                      .join(', ')}
                  </p>
                  {manage && p.review !== 'Rejected' && action('Manage reviewers', focus, false)}
                </>
              )}
              {manage && !reviews(p).some((row) => row.points.length) && (
                <div className="row wrap">
                  {p.review !== 'Cleared' &&
                    act(
                      'Clear review',
                      () => update(p, { review: 'Cleared' }, 'Integrity cleared'),
                      true
                    )}
                  {p.review !== 'Flagged' &&
                    act('Flag', () => update(p, { review: 'Flagged' }, 'Flagged'))}
                  {p.review !== 'Rejected' &&
                    act('Reject', () => update(p, { review: 'Rejected' }, 'Rejected'))}
                </div>
              )}
              {hacker &&
                p.mine &&
                open &&
                !reviews(p).some((row) => row.points.length) &&
                action('Withdraw', focus, false)}
              {judge &&
                myReview &&
                !published &&
                p.review === 'Cleared' &&
                action(myReview.points.length ? 'Edit score' : 'Score project', focus)}
              {(published || org || judge) && (
                <>
                  {p.points.length > 0 && (
                    <>
                      <h3>Weighted average · {score(p).toFixed(1)} / 100</h3>
                      {criteria.map((c, i) => (
                        <div key={c} className="row">
                          {c} ({weights[i]}%)<b className="push">{+p.points[i].toFixed(2)} / 10</b>
                        </div>
                      ))}
                      {p.award && <h3>🏆 {p.award}</h3>}
                      {manage && action('Assign award', focus, false)}
                    </>
                  )}
                  {reviews(p)
                    .filter((row) => published || org || row.judge === activeJudge)
                    .map((row) => (
                      <div key={row.judge} className="inset">
                        <h4>
                          {row.judge} ·{' '}
                          {row.points.length ? rating(row).toFixed(1) + '/100' : 'Awaiting review'}
                        </h4>
                        <p>{row.feedback}</p>
                      </div>
                    ))}
                </>
              )}
            </>
          );
        break;
      case 'Review note':
        if (p)
          return form(long('Review note', p.note), 'Save note', (get) =>
            update(p, { note: get('Review note') }, 'Review note saved')
          );
        break;
      case 'Assign award':
        if (p)
          return form(field('Award name', p.award), 'Save award', (get) =>
            update(p, { award: get('Award name') }, 'Award assigned')
          );
        break;
      case 'Score project':
      case 'Edit score':
        if (p && myReview && !published && judge && p.review === 'Cleared')
          return form(
            <>
              <h3>{p.title}</h3>
              {criteria.map((c, i) => (
                <label key={c}>
                  {c} · {weights[i]}%
                  <input
                    required
                    type="number"
                    min="0"
                    max="10"
                    name={c}
                    placeholder="0–10"
                    defaultValue={myReview.points[i]}
                  />
                </label>
              ))}
              {long('Feedback', myReview.feedback)}
            </>,
            'Submit score',
            (get) => {
              if (!get('Feedback')) return fail('Enter feedback.');
              update(
                p,
                summarize(
                  reviews(p).map((row) =>
                    row.judge === activeJudge
                      ? {
                          judge: activeJudge,
                          points: criteria.map((c) => +get(c)),
                          feedback: get('Feedback'),
                        }
                      : row
                  )
                ),
                'Evaluation saved'
              );
            }
          );
        break;
      case 'Approve rankings':
        return confirm(
          'Confirm the weighted scores for ' +
            ranked.length +
            ' projects. Editing scores will require reapproval.',
          'Approve',
          () =>
            commit('Rankings approved', (v) => {
              v.approved = true;
            })
        );
      case 'Publish results':
        return confirm(
          'This locks scoring and releases results and certificates to participants.',
          'Publish',
          () =>
            commit('Results published', (v) => {
              v.phase = 'Published';
              v.news.unshift('Results are live. See the leaderboard for scores and feedback.');
            })
        );
      case 'Verify certificate':
        return form(field('Certificate ID', focus), 'Verify', (get) => {
          const result = lookup(d, get('Certificate ID'));
          if (!result) return fail('No issued certificate matches this ID.');
          dialog('Verification result', get('Certificate ID'));
        });
      case 'Verification result': {
        const result = lookup(d, focus);
        if (!result) break;
        return (
          <>
            <Status value={result.p.revoked ? 'Revoked' : 'Active'} />
            <h2>{result.p.team}</h2>
            <p>
              {result.e.name} · {result.p.title} · Rank #{result.rank}
            </p>
            <p>{focus.toUpperCase()}</p>
            {action('Verify certificate', '', false)}
          </>
        );
      }
      case 'View certificate':
        if (p)
          return (
            <>
              <div className="certificate">
                <Brand />
                <Medal size={42} />
                <h2>Certificate of achievement</h2>
                <p>
                  {e.name} · {pretty(e.end)}
                </p>
                <h1>{p.team}</h1>
                <h3>
                  {p.title} · Rank #{ranked.indexOf(p) + 1}
                </h3>
                <p>{p.award || p.track}</p>
                <small>DEMO · {certificateId(d.index, ranked.indexOf(p))}</small>
              </div>
              <button className="btn primary" onClick={() => window.print()}>
                <Download />
                Print or save PDF
              </button>
            </>
          );
        break;
      case 'Revoke':
      case 'Restore':
        if (p)
          return confirm(modal + ' this certificate for ' + p.team + '?', modal, () =>
            update(p, { revoked: !p.revoked }, modal + ' certificate')
          );
        break;
      case 'Edit profile':
        return form(
          <>
            {field('Display name', me.name)}
            {long('Bio', me.bio)}
          </>,
          'Save profile',
          (get) =>
            commit(
              'Profile updated',
              (_, data) =>
                Object.assign(data.profiles[r], { name: get('Display name'), bio: get('Bio') }),
              undefined,
              false
            )
        );
      case 'Reset demo':
        return confirm(
          'This clears all changes made in this browser demo.',
          'Restore sample data',
          () => {
            set(initial());
            go('Overview', 0, 0);
            close();
            tell('Demo reset');
          }
        );
    }
  }
  const links = (pages: Page[]) =>
    pages.map((n) => {
      const Icon = icons[n];
      return (
        <button
          aria-current={page === n ? 'page' : undefined}
          className={'nav ' + (page === n ? 'active' : '')}
          key={n}
          onClick={() => go(n)}
        >
          <Icon />
          {n}
          {n === 'Integrity' &&
            e.projects.some((p) => p.review === 'Pending' || p.review === 'Flagged') && (
              <small className="push">
                {e.projects.filter((p) => ['Pending', 'Flagged'].includes(p.review)).length}
              </small>
            )}
        </button>
      );
    });
  const sections = org ? [4, 13] : [2, nav[r].length];
  return (
    <div className={'ah shell ' + (menu ? 'opened ' : '') + (collapsed ? 'collapsed' : '')}>
      {menu && (
        <button aria-label="Close navigation" className="shade" onClick={() => toggle(false)} />
      )}
      <aside>
        <button aria-label="Stride home" className="logo" onClick={exit}>
          <Brand />
        </button>
        <button className="switch row" onClick={() => dialog('Switch event')}>
          <span className="tile">
            <Layers />
          </span>
          <span>
            {e.name}
            <small>{e.org}</small>
          </span>
          <ChevronsUpDown className="push" />
        </button>
        <nav>
          {['Workspace', org ? 'Event management' : 'Event', 'Setup'].map((s, i) => {
            const group = nav[r].slice([0, ...sections][i], sections[i]);
            return group.length ? (
              <React.Fragment key={s}>
                <small>{s}</small>
                {links(group)}
              </React.Fragment>
            ) : null;
          })}
          <small>System</small>
          <button className="nav" onClick={() => dialog('Demo tour')}>
            <Compass />
            Demo tour
          </button>
          {links(['Settings'])}
        </nav>
        <button className="profile row" onClick={() => go('Profile')}>
          <Avatar name={me.name} i={r} />
          <span>
            {me.name}
            <small>{roles[r]}</small>
          </span>
          <ChevronDown className="push" />
        </button>
      </aside>
      <main>
        <header>
          <button
            className="desktop"
            aria-label="Toggle sidebar"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button className="mobile" aria-label="Menu" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <span className="crumb">
            {e.name} <span>/</span> {page}
          </span>
          <button aria-label="Search workspace" className="search" onClick={() => dialog('Search')}>
            <Search /> <span>Search workspace</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button className="tour" onClick={() => dialog('Demo tour')}>
            <Compass />
            Demo tour
          </button>
          <button aria-label="Notifications" className="bell" onClick={() => go('Notifications')}>
            <Bell />
            {me.alerts && (d.read[d.index * 4 + r] || 0) < news.length && <i />}
          </button>
          <button className="btn" onClick={() => dialog('Switch role')}>
            <span className="demo">Demo</span>
            {roles[r]}
            <ChevronDown />
          </button>
        </header>
        <article data-page={slug(page)}>
          <div className="heading row wrap">
            <div>
              <div className="row">
                <h1>
                  {page === 'Overview'
                    ? org
                      ? e.name
                      : admin
                        ? 'Administration'
                        : 'My reviews'
                    : page}
                </h1>
                {!admin && (page === 'Overview' || page === 'Workspace') && (
                  <Status value={e.phase} />
                )}
              </div>
              <p>
                {admin ? 'Platform administration' : page === 'Overview' && org ? e.org : e.name}
              </p>
            </div>
            <div className="push row wrap">
              {org && page === 'Overview' && (
                <>
                  <button className="btn" onClick={() => go('Configuration')}>
                    <Settings />
                    Manage event
                  </button>
                  <button className="btn" onClick={() => dialog('New hackathon')}>
                    <Plus />
                    New hackathon
                  </button>
                </>
              )}
              {judgeControl}
              {!org && action('Switch event', '', false)}
            </div>
          </div>
          {locked
            ? blank('This account is suspended. Switch to Admin to restore access.')
            : content()}
        </article>
      </main>
      {modal && (
        <Modal key={modal} title={modal} close={close}>
          {body()}
        </Modal>
      )}
      {notice && (
        <div role="status" className="toast row">
          <Check />
          {notice}
        </div>
      )}
    </div>
  );
}
