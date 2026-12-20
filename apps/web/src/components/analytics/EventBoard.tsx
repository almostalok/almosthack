'use client';
import { useRouter } from 'next/navigation';
import { useAnalytics } from './use-analytics';
import { Overview } from '../../demo/Overview';

export function EventBoard({ id }: { id: string }) {
  const router = useRouter();
  const report = useAnalytics({ hackathonId: id });
  if (report.error) return <p role="alert">{report.error.message}</p>;
  if (report.isLoading) return <p role="status">Loading overview…</p>;
  const teams = report.teamSizeDistribution.reduce((sum, r) => sum + r.count, 0);
  const projects = report.submissionVelocity.reduce((sum, r) => sum + r.count, 0);
  const registrations = report.registrationFunnel[0]?.count || 0;
  const completed = report.judgeWorkload.reduce((sum, r) => sum + r.completedCount, 0);
  const pending = report.judgeWorkload.reduce((sum, r) => sum + r.assignedCount, 0) - completed;
  const stats = [
    { label: 'Registrations', count: registrations },
    { label: 'Teams', count: teams },
    { label: 'Submissions', count: projects },
    { label: 'Evaluations', count: completed },
  ];
  const rows = [
    { label: 'Judges assigned', count: report.judgeWorkload.length },
    { label: 'Pending evaluations', count: pending },
  ];
  const charts = [
    {
      name: 'Daily registrations',
      items: report.registrationGrowth.slice(-15).map((r) => ({ label: r.label, count: r.daily })),
      total: registrations,
    },
    {
      name: 'Submissions by track',
      items: report.trackAnalytics.map((t) => ({ label: t.trackName, count: t.submissionsCount })),
      total: projects,
    },
  ];
  return (
    <Overview
      key={id}
      stats={stats}
      charts={charts}
      rows={rows}
      tracks={report.trackAnalytics.map((t) => ({
        name: t.trackName,
        entries: t.submissionsCount,
        detail: 'Teams',
        value: String(t.teamsCount),
      }))}
      onVisit={(label) =>
        router.push(
          '/hackathons/' +
            id +
            '/' +
            (['Judges assigned', 'Pending evaluations', 'Evaluations'].includes(label)
              ? 'judging'
              : label.toLowerCase())
        )
      }
    />
  );
}
