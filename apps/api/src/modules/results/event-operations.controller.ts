import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ResultsService } from './results.service';
type Actor = { id: string; email: string };
const identity = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  college: true,
  branch: true,
  skills: true,
  graduationYear: true,
  githubUsername: true,
};
@Controller({ path: 'hackathons/:id/operations', version: '1' })
@UseGuards(SessionAuthGuard)
export class EventOperationsController {
  constructor(
    private db: PrismaService,
    private results: ResultsService
  ) {}
  @Get('feedback')
  async feedback(@Param('id') hackathonId: string, @CurrentUser() actor: Actor) {
    const manager = await this.db.organizationMember.findFirst({
      where: {
        userId: actor.id,
        status: 'ACTIVE',
        role: { in: ['OWNER', 'ADMIN'] },
        organization: { hackathons: { some: { id: hackathonId } } },
      },
    });
    const results = await this.db.resultSet.findFirst({
      where: { hackathonId, status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      include: {
        _count: { select: { entries: true } },
        entries: {
          where: {
            eligibilityStatus: 'ELIGIBLE',
            ...(!manager
              ? { team: { members: { some: { userId: actor.id, status: 'ACTIVE' } } } }
              : {}),
          },
          include: {
            team: true,
            track: true,
            submission: {
              include: {
                evaluations: {
                  where: { status: 'SUBMITTED', assignment: { status: 'COMPLETED' } },
                  include: { scores: { include: { criterion: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!results) return [];
    return results.entries.map((e) => {
      const criteria =
        (
          e.scoreBreakdown as unknown as {
            criteria: {
              criterionId: string;
              criterionName: string;
              weight: number;
              maxScore: number;
              averageScore: number;
            }[];
          } | null
        )?.criteria || [];
      const total = criteria.reduce((sum, c) => sum + c.weight, 0) || 1;
      return {
        awardTitle: e.awardTitle,
        submissionId: e.submissionId,
        projectTitle: e.submission.title,
        teamName: e.team.name,
        teamSlug: e.team.slug,
        trackName: e.track?.name || 'Open',
        status: 'FINAL',
        isPublished: true,
        publishedAt: results.publishedAt,
        rank: e.rank,
        totalRanked: results._count.entries,
        finalScore: e.score,
        maxScore: 100,
        completedEvaluations: e.judgeCount,
        requiredEvaluations: e.judgeCount,
        criteriaBreakdown: criteria.map((c) => {
          const weight = c.weight / total,
            percentageAchieved = c.maxScore ? (100 * c.averageScore) / c.maxScore : 0;
          return {
            criterionId: c.criterionId,
            name: c.criterionName,
            weight,
            weightPercentage: weight * 100,
            rawScore: c.averageScore,
            maxRawScore: c.maxScore,
            weightedScore: weight * percentageAchieved,
            maxWeightedScore: weight * 100,
            percentageAchieved,
          };
        }),
        feedbackList: e.submission.evaluations.map((ev, i) => ({
          id: String(i + 1),
          reviewerDisplay: 'Reviewer ' + (i + 1),
          isAnonymized: true,
          submittedAt: ev.submittedAt,
          generalComment: ev.generalFeedback,
          criterionComments: ev.scores
            .filter((s) => s.comment)
            .map((s) => ({ criterionName: s.criterion.name, comment: s.comment })),
        })),
        timeline: [
          {
            id: 'submitted',
            title: 'Submitted',
            timestamp: e.submission.submittedAt,
            status: 'COMPLETED',
            description: e.submission.title,
          },
          {
            id: 'published',
            title: 'Results published',
            timestamp: results.publishedAt,
            status: 'COMPLETED',
            description: 'Official standings',
          },
        ],
        guarantees: {
          isAnonymized: true,
          criteriaAuditVerified: false,
          weightsNormalized: true,
          calibrationApplied: false,
        },
      };
    });
  }
  @Get('panel')
  async panel(@Param('id') hackathonId: string, @CurrentUser() actor: Actor) {
    await this.results.assertOrganizerAccess(hackathonId, actor.id);
    const [event, projects, members] = await this.db.$transaction([
      this.db.hackathon.findUniqueOrThrow({
        where: { id: hackathonId },
        select: { judgingState: true },
      }),
      this.db.submission.findMany({
        where: { hackathonId, status: { in: ['FINALIZED', 'SUBMITTED', 'UNDER_REVIEW'] } },
        include: {
          team: { include: { members: { where: { status: 'ACTIVE' } } } },
          track: true,
          assignments: {
            include: {
              judgeUser: { select: { name: true } },
              evaluation: { include: { scores: { include: { criterion: true } } } },
            },
          },
        },
      }),
      this.db.eventJudge.findMany({
        where: { hackathonId },
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);
    const submissions = projects.map((p) => {
      const active = p.assignments.filter((a) => a.status !== 'REVOKED');
      const assignedJudges = active.map((a) => ({
        judgeId: a.judgeUserId,
        judgeName: a.judgeUser.name,
        status: a.status,
        score: a.evaluation?.totalScore,
      }));
      const requiredEvaluations = Math.max(1, Math.min(members.length, 2), active.length),
        completedEvaluations = active.filter((a) => a.status === 'COMPLETED').length;
      return {
        id: p.id,
        submissionId: p.id,
        projectTitle: p.title,
        teamName: p.team.name,
        teamSlug: p.team.slug,
        trackName: p.track?.name,
        requiredEvaluations,
        completedEvaluations,
        assignedJudges,
        status:
          completedEvaluations >= requiredEvaluations
            ? 'COMPLETE'
            : active.length >= requiredEvaluations
              ? 'IN_PROGRESS'
              : 'NEEDS_JUDGES',
      };
    });
    const judges = members.map(({ userId, user }) => {
      const assigned = projects.flatMap((p) =>
        p.assignments.filter((a) => a.judgeUserId === userId && a.status !== 'REVOKED')
      );
      const assignedCount = assigned.length,
        completedCount = assigned.filter((a) => a.status === 'COMPLETED').length;
      const conflicts = projects
        .filter(
          (p) =>
            p.team.members.some((m) => m.userId === userId) ||
            p.assignments.some((a) => a.judgeUserId === userId && a.status === 'REVOKED')
        )
        .map((p) => ({
          submissionId: p.id,
          projectTitle: p.title,
          reason: 'Team member or recused reviewer',
        }));
      return {
        ...user,
        id: userId,
        userId,
        assignedCount,
        completedCount,
        remainingCount: assignedCount - completedCount,
        completionRate: assignedCount ? Math.round((100 * completedCount) / assignedCount) : 0,
        status: !assignedCount
          ? 'PENDING'
          : assignedCount === completedCount
            ? 'COMPLETED'
            : 'ON_TRACK',
        isCalibrated: false,
        conflicts,
      };
    });
    const evaluations = projects.flatMap((p) =>
      p.assignments.flatMap((a) => {
        const ev = a.evaluation;
        if (a.status === 'REVOKED' || !ev) return [];
        return [
          {
            id: ev.id,
            assignmentId: a.id,
            submissionId: p.id,
            projectTitle: p.title,
            teamName: p.team.name,
            judgeUserId: a.judgeUserId,
            judgeName: a.judgeUser.name,
            status: ev.status,
            totalScore: ev.totalScore ?? 0,
            maxScore: 100,
            generalFeedback: ev.generalFeedback,
            submittedAt: ev.submittedAt,
            createdAt: ev.createdAt,
            criterionScores: ev.scores.map((s) => ({
              criterionId: s.criterionId,
              criterionName: s.criterion.name,
              score: s.score,
              maxScore: s.criterion.maxScore,
              weight: s.criterion.weight,
              comment: s.comment,
            })),
          },
        ];
      })
    );
    return { judges, submissions, evaluations, state: event.judgingState };
  }
  @Get()
  async roster(@Param('id') hackathonId: string, @CurrentUser() actor: Actor) {
    await this.results.assertOrganizerAccess(hackathonId, actor.id);
    const [config, rows, groups] = await this.db.$transaction([
      this.db.hackathonConfiguration.findUnique({ where: { hackathonId } }),
      this.db.participantRegistration.findMany({
        where: { hackathonId, status: { not: 'WITHDRAWN' } },
        include: { user: { select: identity }, track: { select: { name: true } } },
        orderBy: { registeredAt: 'desc' },
      }),
      this.db.team.findMany({
        where: { hackathonId, status: 'ACTIVE' },
        include: {
          members: { where: { status: 'ACTIVE' }, include: { user: { select: identity } } },
          invitations: { include: { inviteeUser: { select: { name: true, email: true } } } },
          submissions: { select: { title: true, status: true } },
        },
      }),
    ]);
    const minTeamSize = config?.minTeamSize ?? 1,
      maxTeamSize = config?.maxTeamSize ?? 4;
    const teams = groups.map((t) => {
      const members = t.members.map((m) => ({
        ...m.user,
        id: m.id,
        userId: m.userId,
        username: m.user.githubUsername || m.user.name,
        role: m.role,
        status: m.status,
        joinedAt: m.joinedAt,
      }));
      const captain = members.find((m) => m.role === 'CAPTAIN') || members[0];
      const captainRecord = rows.find((p) => p.userId === captain?.userId);
      const memberCount = members.length,
        sub = t.submissions[0];
      return {
        id: t.id,
        hackathonId,
        name: t.name,
        slug: t.slug,
        description: t.description,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        status: t.locked ? 'LOCKED' : 'ACTIVE',
        sizeStatus:
          memberCount < minTeamSize
            ? 'BELOW_MIN'
            : memberCount >= maxTeamSize
              ? 'FULL'
              : 'COMPLETE',
        trackId: captainRecord?.trackId,
        trackName: captainRecord?.track?.name,
        memberCount,
        minTeamSize,
        maxTeamSize,
        captain,
        members,
        invitations: t.invitations.map((a) => ({
          ...a,
          inviteeName: a.inviteeUser.name,
          inviteeEmail: a.inviteeUser.email,
        })),
        submissionStatus: sub ? (sub.status === 'DRAFT' ? 'DRAFT' : 'SUBMITTED') : 'NONE',
        submissionTitle: sub?.title,
      };
    });
    const members = new Map(
      teams.flatMap((t) =>
        t.members.map(
          (m) =>
            [
              m.userId,
              { teamId: t.id, teamName: t.name, teamRole: m.role, teamMemberCount: t.memberCount },
            ] as const
        )
      )
    );
    const participants = rows.map((p) => ({
      ...p.user,
      id: p.id,
      userId: p.userId,
      username: p.user.githubUsername || p.user.name,
      githubHandle: p.user.githubUsername,
      college: p.user.college || '',
      branch: p.user.branch || '',
      gradYear: p.user.graduationYear || 0,
      status: p.status === 'REGISTERED' ? 'APPROVED' : p.status,
      registeredAt: p.registeredAt,
      trackId: p.trackId,
      trackName: p.track?.name,
      ...members.get(p.userId),
    }));
    return {
      teams,
      participants,
      minTeamSize,
      maxTeamSize,
      unassigned: participants.filter((p) => !p.teamId && p.status === 'APPROVED'),
    };
  }
  @Post(':op')
  async change(
    @Param('id') hackathonId: string,
    @Param('op') op: string,
    @CurrentUser() actor: Actor,
    @Body() data: Record<string, unknown>
  ) {
    const { organizationId } = await this.results.assertOrganizerAccess(hackathonId, actor.id);
    const string = (key: string) => {
      const v = data?.[key];
      if (typeof v !== 'string' || !v.trim() || v.length > 150)
        throw new BadRequestException('Invalid ' + key);
      return v.trim();
    };
    return this.db.$transaction(
      async (tx) => {
        const event = await tx.hackathon.findUniqueOrThrow({
          where: { id: hackathonId },
          include: { configuration: true },
        });
        if (
          ['ARCHIVED', 'COMPLETED'].includes(event.status) ||
          (await tx.resultSet.count({
            where: { hackathonId, status: { in: ['PUBLISHED', 'APPROVED'] } },
          }))
        )
          throw new ConflictException('Event is locked.');
        let id = hackathonId;
        const extra: Record<string, string | string[]> = {};
        if (op === 'add-judge') {
          const user = await tx.user.findUnique({
            where: { email: string('email').toLowerCase() },
            select: { id: true },
          });
          if (!user) throw new BadRequestException('Enter an existing account email.');
          await tx.eventJudge.upsert({
            where: { hackathonId_userId: { hackathonId, userId: user.id } },
            create: { hackathonId, userId: user.id },
            update: {},
          });
          extra.userId = user.id;
        } else if (op === 'registration') {
          const ids = data.ids;
          if (
            !Array.isArray(ids) ||
            !ids.length ||
            ids.length > 500 ||
            ids.some((i) => typeof i !== 'string')
          )
            throw new BadRequestException('Select registrations');
          const status = string('status');
          if (status !== 'REGISTERED' && status !== 'REJECTED' && status !== 'WAITLISTED')
            throw new BadRequestException('Invalid decision');
          const records = await tx.participantRegistration.findMany({
            where: { id: { in: ids }, hackathonId, status: { not: 'WITHDRAWN' } },
          });
          if (records.length !== ids.length)
            throw new ConflictException('Registration no longer available');
          if (
            status !== 'REGISTERED' &&
            (await tx.teamMember.count({
              where: {
                userId: { in: records.map((x) => x.userId) },
                status: 'ACTIVE',
                team: { hackathonId, status: 'ACTIVE' },
              },
            }))
          )
            throw new ConflictException('Remove team membership before changing registration.');
          await tx.participantRegistration.updateMany({
            where: { hackathonId, id: { in: ids } },
            data: { status },
          });
          Object.assign(extra, {
            ids,
            status,
            reason: typeof data.reason === 'string' ? data.reason.slice(0, 1000) : '',
          });
        } else if (op === 'judging') {
          const judgingState = string('state');
          if (!['OPEN', 'PAUSED', 'CLOSED'].includes(judgingState))
            throw new BadRequestException('Invalid state');
          await tx.hackathon.update({ where: { id: hackathonId }, data: { judgingState } });
          extra.judgingState = judgingState;
        } else {
          const team =
            op === 'create'
              ? null
              : await tx.team.findFirst({
                  where: { id: string('teamId'), hackathonId, status: 'ACTIVE' },
                  include: { members: { where: { status: 'ACTIVE' } }, submissions: true },
                });
          if (!team && op !== 'create') throw new BadRequestException('Unknown event team');
          if (
            team &&
            op !== 'lock' &&
            (team.locked ||
              team.submissions.some((s) => s.status !== 'DRAFT' && s.status !== 'WITHDRAWN'))
          )
            throw new ConflictException('This roster is locked.');
          if (team) id = team.id;
          if (op === 'create' || op === 'add') {
            if (event.configuration?.participationMode === 'INDIVIDUAL')
              throw new ConflictException('Individual event');
            const max = event.configuration?.maxTeamSize ?? 4;
            if (team && team.members.length >= max) throw new ConflictException('Team is full.');
            const rows = await tx.participantRegistration.findMany({
              where: {
                hackathonId,
                status: 'REGISTERED',
                ...(team
                  ? { id: string('unassignedId') }
                  : {
                      user: {
                        OR: [{ email: string('captainName') }, { name: string('captainName') }],
                      },
                    }),
              },
            });
            if (rows.length !== 1)
              throw new BadRequestException('Use a unique registered participant email or name.');
            const userId = rows[0].userId;
            if (
              await tx.teamMember.count({
                where: { userId, status: 'ACTIVE', team: { hackathonId, status: 'ACTIVE' } },
              })
            )
              throw new ConflictException('Builder already belongs to a team.');
            if (!team) {
              if (data.trackId && data.trackId !== rows[0].trackId)
                throw new ConflictException('Choose the captain’s registered track.');
              const created = await tx.team.create({
                data: {
                  hackathonId,
                  name: string('name'),
                  slug: randomUUID(),
                  createdByUserId: userId,
                  members: { create: { userId, role: 'CAPTAIN' } },
                },
              });
              id = created.id;
            } else
              await tx.teamMember.upsert({
                where: { teamId_userId: { teamId: id, userId } },
                create: { teamId: id, userId },
                update: { status: 'ACTIVE', role: 'MEMBER', leftAt: null, joinedAt: new Date() },
              });
            extra.userId = userId;
          } else if (team && op === 'remove') {
            const member = team.members.find((m) => m.id === string('memberId'));
            if (!member || member.role === 'CAPTAIN')
              throw new ConflictException('Transfer captaincy before removal.');
            await tx.teamMember.update({
              where: { id: member.id },
              data: { status: 'LEFT', leftAt: new Date() },
            });
            extra.userId = member.userId;
          } else if (team && op === 'lock') {
            await tx.team.update({ where: { id }, data: { locked: !team.locked } });
          } else if (team && op === 'dissolve') {
            await tx.team.update({ where: { id }, data: { status: 'DISSOLVED' } });
            await tx.teamMember.updateMany({
              where: { teamId: id, status: 'ACTIVE' },
              data: { status: 'LEFT', leftAt: new Date() },
            });
            await tx.teamInvitation.updateMany({
              where: { teamId: id, status: 'PENDING' },
              data: { status: 'CANCELLED' },
            });
          } else throw new BadRequestException('Invalid operation');
        }
        await tx.auditLog.create({
          data: {
            actorId: actor.id,
            actorEmail: actor.email,
            action: 'event.' + op,
            targetEntity: id === hackathonId ? 'Hackathon' : 'Team',
            targetId: id,
            metadata: { hackathonId, organizationId, ...extra },
          },
        });
        return { id };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }
}
