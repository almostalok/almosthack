export const roles = ['Organizer', 'Participant', 'Judge', 'Admin'] as const;
export type Role = (typeof roles)[number];
export const names = ['Aarav Mehta', 'Mira Shah', 'Rohan Kapoor', 'Anya Roy'];
export const tracks = ['AI & ML', 'Developer tools', 'Climate', 'Health', 'Open innovation'];
export const colors = ['#4783ff', '#91bfff', '#8dc6be', '#808b9c', '#dad6ca'];
export const weights = [40, 35, 25];
export const criteria = ['Innovation', 'Execution', 'Impact'];
export const score = (p: Project) =>
  p.points.length ? p.points.reduce((t, v, i) => t + v * weights[i], 0) / 10 : 0;
export const initials = (s: string) =>
  s
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
export const phases = ['Draft', 'Open', 'Judging', 'Published'];
export type Evaluation = { judge: string; points: number[]; feedback: string };
export type Project = {
  panel?: Evaluation[];
  evidence?: string;
  note?: string;
  link?: string;
  source?: string;
  title: string;
  team: string;
  repo: string;
  description: string;
  track: string;
  review: string;
  judge: string;
  points: number[];
  feedback: string;
  award: string;
  revoked: boolean;
  mine: boolean;
};
export type Person = { name: string; team: string; status: string; day: number };
export type EventData = {
  name: string;
  org: string;
  date: string;
  end: string;
  phase: string;
  rules: string;
  tracks: string[];
  people: Person[];
  teams: string[];
  judges: string[];
  activeJudge?: string;
  pendingNews?: { text: string; at: number }[];
  invitations?: { team: string; name: string; status: string }[];
  requireApproval?: boolean;

  projects: Project[];
  news: string[];
  log: string[];
  repo: string;
  source?: string;
  link?: string;
  draft: string;
  summary: string;
  track: string;
  approved: boolean;
};
export function emptyEvent(name: string, org: string, date: string, end: string): EventData {
  return {
    name,
    org,
    date,
    end,
    phase: 'Draft',
    rules:
      'Build original work during the event. Credit external libraries and datasets. Teams may have up to four members. Submit a public repository and a working prototype.',
    tracks: [...tracks],
    people: [],
    teams: [],
    judges: [],
    projects: [],
    news: [],
    log: ['Event created'],
    repo: '',
    draft: '',
    summary: '',
    track: tracks[0],
    approved: false,
  };
}
const titles = [
  'Orbit AI',
  'Patchwork',
  'Canopy',
  'PulseCheck',
  'Wayfinder',
  'Scribe',
  'Forge CLI',
  'Terra',
  'Lumen',
  'Echo Map',
  'QueryKit',
  'Threadline',
  'Leafprint',
  'Beacon',
  'Campus Loop',
  'Lexicon',
  'Shipyard',
  'Rewild',
  'Breathe',
  'OpenLane',
];
const descriptions = [
  'Turn hours of recorded lectures into searchable notes with timestamped citations.',
  'Preview pull requests in isolated workspaces with live logs and a shareable URL.',
  'Map urban tree cover and suggest cooler walking routes using satellite data.',
  'Help clinics prioritize follow-up calls with an accessible symptom diary.',
  'Find accessible transit routes with crowdsourced elevator updates.',
  'Build multilingual meeting summaries with on-device speech recognition.',
  'Replay CI failures locally using a portable terminal toolkit.',
  'Estimate the carbon cost of grocery baskets from receipts.',
  'Connect volunteer interpreters with community health workers.',
  'Collect local history in a public audio atlas.',
];
const first =
  'Ishaan Zara Dev Aria Neil Tara Sam Kavya Aditya Priya Kabir Aditi Noah Leah Vivaan Nisha Aman Sia Karan Riya Jay Sana Leo Kunal'.split(
    ' '
  );
const last =
  'Gupta Patel Rao Jain Chen Singh Das Iyer Kumar Gupta Bose Verma Joshi Khan Park Sharma Ali Desai Miller Kim Arora Thomas Nair Wu'.split(
    ' '
  );
const teamNames =
  'Vector Syntax Evergreen Vital Atlas Nimbus Circuit Fern Nova Compass Binary Alloy Sprout Prism Relay Pixel Quantum Tide Lunar Spark'.split(
    ' '
  );
function seed(name: string, phase: string, date: string, end: string, n: number) {
  const e = emptyEvent(name, 'Builders Club', date, end);
  e.phase = phase;
  e.judges = [names[2], 'Nadia Chen', 'Ishan Rao'];
  e.teams = Array.from(
    { length: n },
    (_, i) => teamNames[i % 20] + (i >= 20 ? ' ' + (1 + Math.floor(i / 20)) : '')
  );
  const history = [
    4, 7, 6, 12, 9, 11, 16, 10, 14, 19, 13, 17, 20, 14, 18, 23, 20, 19, 26, 21, 24, 22, 18, 25, 19,
    23, 16, 20, 11, 13,
  ];
  const days = history.flatMap((v, i) => Array(v).fill(i));
  e.people = Array.from({ length: n * 4 }, (_, i) => ({
    name: first[i % 24] + ' ' + last[Math.floor(i / 24)],
    team: i >= n * 4 - 3 ? '' : e.teams[Math.floor(i / 4)],
    status: 'Accepted',
    day: days[Math.floor((i * days.length) / (n * 4))],
  }));
  e.projects = e.teams.slice(0, Math.ceil(n * 0.75)).map((team, i) => {
    const reviewed =
      phase === 'Published' || (phase === 'Judging' ? i !== 0 : i >= 4 && i % 5 !== 0);
    return {
      team,
      title:
        titles[i % 20] + (['', ' Studio', ' Labs', ' Pro', ' Cloud'][Math.floor(i / 20)] || ''),
      description: descriptions[i % 10],
      source:
        i === 0
          ? 'function search(entries,query){return entries.filter(entry=>entry.text.toLowerCase().includes(query.toLowerCase()))}'
          : undefined,
      repo:
        'github.com/' +
        team.toLowerCase().replace(' ', '-') +
        '/' +
        titles[i % 20].toLowerCase().replace(' ', '-'),
      track: tracks[i % 5],
      review:
        phase !== 'Open' || i >= 4
          ? 'Cleared'
          : i === 1
            ? 'Flagged'
            : i === 0
              ? 'Cleared'
              : 'Pending',
      judge: e.judges[i % 3],
      points: reviewed ? [10 - (i % 5), 9 - (i % 4), 10 - (i % 3)] : [],
      feedback: reviewed
        ? 'Strong prototype and a clear audience. Show how the workflow holds up with a larger dataset.'
        : '',
      award: '',
      revoked: false,
      mine: false,
    };
  });
  if (phase === 'Published') {
    e.people[0].name = names[1];
    e.projects[0].mine = true;
    e.repo = e.projects[0].repo;
    e.projects[0].award = 'Best prototype';
    e.approved = true;
  }
  e.news = [
    'Demo day starts at 5 PM in the main hall. Bring your laptop and a two-minute walkthrough.',
    'Mentor office hours are open in Studio B.',
  ];
  e.log =
    phase === 'Published'
      ? ['Results published', 'Rankings approved', 'Judging completed']
      : [
          'Vector submitted Orbit AI',
          'Patchwork flagged for review',
          'Nadia Chen scored Wayfinder',
          'Mentor schedule announced',
          'Team Evergreen joined Climate',
        ];
  return e;
}
export function initial() {
  return {
    events: [
      seed('Buildspace 2026', 'Open', '2026-12-18', '2026-12-20', 96),
      seed('Code for Good', 'Judging', '2026-12-08', '2026-12-10', 40),
      seed('Hack the City', 'Published', '2026-11-14', '2026-11-16', 24),
    ],
    index: 0,
    orgs: ['Builders Club', 'Open Campus'],
    profiles: names.map((name, i) => ({
      name,
      bio: ['Community lead', 'Frontend developer', 'Engineering lead', 'Platform operations'][i],
      alerts: true,
    })),
    suspended: [] as string[],
    read: [0, 0, 0, 0],
    role: 0,
  };
}
export type Data = ReturnType<typeof initial>;
