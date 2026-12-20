'use client';
import { useRouter } from 'next/navigation';
import { useAnalytics } from './use-analytics';
import { EventDesk, WorkList } from '../../demo/Focus';
import type { HackathonEntity } from '@almosthack/types';

export function EventBoard({ event }: { event: HackathonEntity }) {
  const router = useRouter(),
    id = event.id;
  const report = useAnalytics({ hackathonId: id });
  if (report.error) return <p role="alert">{report.error.message}</p>;
  if (report.isLoading) return <p role="status">Loading overview…</p>;
  const go = (name: string) => router.push('/hackathons/' + id + '/' + name.toLowerCase());
  const link = (name: string) => () => go(name);
  const teams = report.teamSizeDistribution.reduce((n, t) => n + t.count, 0);
  const projects = report.submissionVelocity.reduce((n, t) => n + t.count, 0);
  const judges = report.judgeWorkload;
  const waiting = judges.filter((j) => j.completedCount < j.assignedCount);
  const left = waiting.reduce((n, j) => n + j.assignedCount - j.completedCount, 0);
  const setup = event.status === 'DRAFT',
    finished = ['COMPLETED', 'ARCHIVED'].includes(event.status);
  const current = setup
    ? 0
    : finished
      ? 4
      : judges.length
        ? 3
        : projects || event.status === 'LIVE'
          ? 2
          : 1;
  const task = setup
    ? [
        'Finish setting up your event',
        'Check the rules, tracks and deadlines before opening registration.',
        'Review configuration',
        'Configuration',
      ]
    : finished
      ? [
          'Check the final standings',
          'Review published rankings and awards for this event.',
          'View results',
          'Results',
        ]
      : left
        ? [
            left === 1 ? 'One evaluation left' : left + ' evaluations left',
            'Check which judges still have projects in their queue.',
            'Open judging',
            'Judging',
          ]
        : judges.length
          ? [
              'Check scoring coverage',
              'All existing assignments are scored. Check for unassigned entries before releasing results.',
              'Check assignments',
              'Judging',
            ]
          : projects
            ? [
                'Review submitted projects',
                'Check the submissions and confirm which projects can move on to judging.',
                'Review submissions',
                'Submissions',
              ]
            : report.unassignedCount
              ? [
                  'Help builders find a team',
                  report.unassignedCount +
                    ' registered without a team. Check the roster for open places.',
                  'View teams',
                  'Teams',
                ]
              : [
                  'Review registration',
                  'Check applications and confirm who can take part.',
                  'Open registrations',
                  'Registrations',
                ];
  const date = (time: string | Date) =>
    new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <EventDesk
      go={go}
      current={current}
      dates={[date(event.startsAt), date(event.endsAt)]}
      totals={[report.registrationFunnel[0]?.count || 0, teams, projects]}
      task={{
        label: finished ? 'Wrap-up' : 'Next step',
        title: task[0],
        detail: task[1],
        cta: task[2],
        act: link(task[3]),
        variant: current,
      }}
    >
      {left && !finished ? (
        <WorkList
          title="Outstanding reviews"
          more={{ title: 'All judges', act: link('Judging') }}
          items={waiting.slice(0, 3).map((j) => ({
            name: j.judgeName,
            info: j.completedCount + ' of ' + j.assignedCount + ' evaluations complete',
            act: link('Judging'),
          }))}
        />
      ) : (
        <WorkList
          title={finished ? 'After the event' : setup ? 'Before launch' : 'Event operations'}
          items={(finished
            ? [
                ['Certificates', 'Issue or check credentials'],
                ['Announcements', 'Share the results'],
              ]
            : setup
              ? [
                  ['Tracks', 'Define project challenges'],
                  ['Rules', 'Review participation requirements'],
                ]
              : [
                  ['Registrations', 'Review applications'],
                  ['Teams', 'Check rosters and invitations'],
                  ['Submissions', 'Inspect projects and repository snapshots'],
                ]
          ).map(([name, info]) => ({ name, info, act: link(name) }))}
        />
      )}
    </EventDesk>
  );
}
