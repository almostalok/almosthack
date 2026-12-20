import {
  Body,
  Post,
  BadRequestException,
  ConflictException,
  NotFoundException,
  Controller,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';
import { ResultsService } from './results.service';
import { PrismaService } from '../../database/prisma.service';
const pct = (n: number, total: number) => (total ? Math.round((n * 100) / total) : 0);
const avg = (values: number[]) =>
  values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)) : 0;
function trend(times: Date[]) {
  const buckets = new Map<string, number>();
  for (const date of times) {
    const key = date.toISOString().slice(0, 10);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  let cumulative = 0;
  return [...buckets.keys()].sort().map((date) => {
    const daily = buckets.get(date)!;
    cumulative += daily;
    return { date, daily, cumulative, label: date.slice(5) };
  });
}

@Controller({ version: '1' })
@UseGuards(SessionAuthGuard)
export class AnalyticsController {
  constructor(
    private db: PrismaService,
    private results: ResultsService
  ) {}
  @Post('judge-assignments/:id/conflict')
  async conflict(
    @Param('id') id: string,
    @CurrentUser() actor: { id: string; email: string },
    @Body('reason') reason: string
  ) {
    if (typeof reason !== 'string' || !reason.trim() || reason.length > 1000)
      throw new BadRequestException('Explain the conflict in up to 1000 characters.');
    return this.db.$transaction(async (tx) => {
      const assignment = await tx.judgeAssignment.findFirst({
        where: { id, judgeUserId: actor.id },
        include: { hackathon: true },
      });
      if (!assignment) throw new NotFoundException('Assignment not found');
      const r = await tx.judgeAssignment.updateMany({
        where: { id, judgeUserId: actor.id, status: { in: ['ASSIGNED', 'IN_PROGRESS'] } },
        data: { status: 'REVOKED' },
      });
      if (!r.count) throw new ConflictException('Assignment already closed.');
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          action: 'judge.conflict',
          targetEntity: 'JudgeAssignment',
          targetId: id,
          metadata: {
            organizationId: assignment.hackathon.organizationId,
            hackathonId: assignment.hackathonId,
            reason,
          },
        },
      });
      return r;
    });
  }
  @Get('hackathons/:id/analytics')
  async get(@Param('id') hackathonId: string, @CurrentUser('id') actorId: string) {
    await this.results.assertOrganizerAccess(hackathonId, actorId);
    const [people, teams, projects, tracks, jobs, event] = await this.db.$transaction([
      this.db.participantRegistration.findMany({
        where: { hackathonId },
        select: { registeredAt: true, userId: true, status: true },
      }),
      this.db.team.findMany({
        where: { hackathonId, status: 'ACTIVE' },
        select: { members: { where: { status: 'ACTIVE' }, select: { userId: true } } },
      }),
      this.db.submission.findMany({
        where: { hackathonId, status: { not: 'WITHDRAWN' } },
        select: { id: true, trackId: true, teamId: true, submittedAt: true },
      }),
      this.db.hackathonTrack.findMany({ where: { hackathonId }, select: { id: true, name: true } }),
      this.db.judgeAssignment.findMany({
        where: { hackathonId, status: { not: 'REVOKED' } },
        select: {
          judgeUserId: true,
          judgeUser: { select: { name: true } },
          submissionId: true,
          evaluation: { select: { status: true, totalScore: true } },
        },
      }),
      this.db.hackathon.findUniqueOrThrow({ where: { id: hackathonId }, select: { endsAt: true } }),
    ]);
    const active = people.filter((p) => p.status === 'REGISTERED');
    const grouped = new Set(teams.flatMap((t) => t.members.map((a) => a.userId)));
    const inTeam = active.filter((p) => grouped.has(p.userId)).length;
    const stages = [people.length, active.length, inTeam];
    const registrationFunnel = stages.map((count, i) => ({
      stage: ['Registrations', 'Registered', 'In teams'][i],
      description: ['All registrations', 'Currently active', 'Active builders in teams'][i],
      count,
      percentage: pct(count, people.length),
      dropoffPercentage: i ? pct(stages[i - 1] - count, stages[i - 1]) : 0,
    }));
    const submitted = projects.flatMap((p) => (p.submittedAt ? [p.submittedAt] : []));
    const scores = (rows: typeof jobs) =>
      rows.flatMap((j) =>
        j.evaluation?.status === 'SUBMITTED' && j.evaluation.totalScore !== null
          ? [j.evaluation.totalScore]
          : []
      );
    const sizes = new Set(teams.map((t) => t.members.length));
    const teamSizeDistribution = [...sizes]
      .sort((a, b) => a - b)
      .map((size) => {
        const count = teams.filter((t) => t.members.length === size).length;
        return { size, label: size + ' members', count, percentage: pct(count, teams.length) };
      });
    const judgeWorkload = Array.from(new Set(jobs.map((j) => j.judgeUserId))).map((judgeId) => {
      const assigned = jobs.filter((j) => j.judgeUserId === judgeId),
        completedCount = assigned.filter((j) => j.evaluation?.status === 'SUBMITTED').length;
      return {
        judgeId,
        judgeName: assigned[0].judgeUser.name,
        judgeRole: 'Judge',
        assignedCount: assigned.length,
        completedCount,
        completionPercentage: pct(completedCount, assigned.length),
        avgScoreGiven: avg(scores(assigned)),
      };
    });
    const trackAnalytics = tracks.map((t) => {
      const group = projects.filter((p) => p.trackId === t.id),
        ids = new Set(group.map((p) => p.id)),
        submissionsCount = group.filter((p) => p.submittedAt).length;
      return {
        trackId: t.id,
        trackName: t.name,
        teamsCount: new Set(group.map((p) => p.teamId)).size,
        submissionsCount,
        completionRate: pct(submissionsCount, group.length),
        averageScore: avg(scores(jobs.filter((j) => ids.has(j.submissionId)))),
      };
    });
    const end = event.endsAt.getTime();
    const buckets = new Map<string, number>();
    for (const time of submitted.sort((a, b) => a.getTime() - b.getTime())) {
      const k = Math.floor((time.getTime() - end) / 21600000);
      const label = k === -1 ? 'Final 6h' : k >= 0 ? 'Late' : 'T' + k * 6 + 'h';
      buckets.set(label, (buckets.get(label) || 0) + 1);
    }
    let sum = 0;
    const remaining = jobs.filter((j) => j.evaluation?.status !== 'SUBMITTED').length;
    const unassignedCount = active.length - inTeam;
    return {
      registrationFunnel,
      registrationGrowth: trend(people.map((p) => p.registeredAt)),
      teamSizeDistribution,
      submissionVelocity: Array.from(buckets, ([label, count]) => ({
        label,
        count,
        timeBucket: label,
        isDeadlineWindow: label === 'Final 6h',
        cumulative: (sum += count),
      })),
      judgeWorkload,
      trackAnalytics,
      unassignedCount,
      totalApproved: active.length,
      eventHealth: [
        {
          category: 'Teams',
          status: unassignedCount ? 'ATTENTION' : 'HEALTHY',
          metric: String(unassignedCount),
          message: 'Unassigned participants',
        },
        {
          category: 'Judging',
          status: remaining ? 'IN_PROGRESS' : jobs.length ? 'COMPLETED' : 'ATTENTION',
          metric: String(remaining),
          message: jobs.length ? 'Outstanding evaluations' : 'No judge assignments',
        },
      ],
      operationalInsights: [
        {
          id: 'submissions',
          category: 'SUBMISSIONS',
          impact: 'INFO',
          title: 'Submission progress',
          metric: submitted.length + ' / ' + projects.length,
          description: 'Submitted projects out of all active entries.',
        },
      ],
    };
  }
}
