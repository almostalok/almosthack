import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import { Certificate } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';
import { ResultsService } from './results.service';

type Actor = { id: string; email: string };
function publicFields(c: Certificate) {
  const snapshot = {
    verificationId: c.verificationId,
    issuedAt: c.issuedAt,
    title: c.title,
    teamName: c.teamName,
    participantName: c.participantName,
    hackathonName: c.hackathonName,
    type: c.type,
  };
  return {
    ...snapshot,
    signatureHash: createHash('sha256').update(JSON.stringify(snapshot)).digest('hex'),
    status: c.revokedAt ? 'REVOKED' : 'ISSUED',
    revokedAt: c.revokedAt,
  };
}

@Controller({ version: '1' })
export class CredentialsController {
  constructor(
    private db: PrismaService,
    private results: ResultsService
  ) {}

  @Get('verify/:code')
  async verify(@Param('code') verificationId: string) {
    const c = await this.db.certificate.findFirst({
      where: { verificationId, entry: { resultSet: { status: 'PUBLISHED' } } },
    });
    if (!c) throw new NotFoundException('No current certificate found.');
    return publicFields(c);
  }

  @Get('me/certificates')
  @UseGuards(SessionAuthGuard)
  async mine(@CurrentUser() actor: Actor) {
    const rows = await this.db.certificate.findMany({
      where: { userId: actor.id, revokedAt: null, entry: { resultSet: { status: 'PUBLISHED' } } },
      include: { entry: { select: { resultSet: { select: { hackathonId: true } } } } },
      orderBy: { issuedAt: 'desc' },
    });
    return rows.map((c) => ({
      ...publicFields(c),
      id: c.id,
      hackathonId: c.entry.resultSet.hackathonId,
    }));
  }

  private async candidates(hackathonId: string, hackathonName: string) {
    const entries = await this.db.resultEntry.findMany({
      where: { resultSet: { hackathonId, status: 'PUBLISHED' }, eligibilityStatus: 'ELIGIBLE' },
      include: {
        certificates: true,
        team: {
          include: {
            members: {
              where: { status: 'ACTIVE' },
              include: { user: { select: { name: true, email: true } } },
            },
          },
        },
      },
    });
    return entries.flatMap((entry) =>
      entry.team.members.map((m) => {
        const existing = entry.certificates.find((c) => c.userId === m.userId);
        const row = {
          entryId: entry.id,
          userId: m.userId,
          participantName: m.user.name,
          hackathonName,
          teamName: entry.team.name,
          type: entry.isWinner ? 'WINNER' : 'PARTICIPATION',
          title: entry.awardTitle || 'Certificate of participation',
        };
        return { existing, row, email: m.user.email };
      })
    );
  }

  @Get('hackathons/:id/certificates')
  @UseGuards(SessionAuthGuard)
  async list(@Param('id') id: string, @CurrentUser() actor: Actor) {
    const { hackathonName } = await this.results.assertOrganizerAccess(id, actor.id);
    return (await this.candidates(id, hackathonName)).map(({ existing: c, row, email }) => ({
      ...row,
      hackathonId: id,
      participantEmail: email,
      participantId: row.userId,
      ...(c
        ? { ...publicFields(c), id: c.id, revocationReason: c.reason }
        : {
            id: row.entryId + '-' + row.userId,
            status: 'PENDING',
            verificationId: '',
            signatureHash: '',
          }),
    }));
  }

  @Post('hackathons/:id/certificates/issue')
  @UseGuards(SessionAuthGuard)
  async issue(@Param('id') id: string, @CurrentUser() actor: Actor, @Body('type') type: string) {
    const { hackathonName, organizationId } = await this.results.assertOrganizerAccess(
      id,
      actor.id
    );
    if (!['ALL', 'WINNER', 'PARTICIPATION'].includes(type))
      throw new BadRequestException('Invalid certificate category.');
    const rows = (await this.candidates(id, hackathonName))
      .filter((c) => !c.existing && (type === 'ALL' || c.row.type === type))
      .map((c) => c.row);
    if (!rows.length)
      throw new ConflictException(
        'No pending certificates for this category. Publish eligible results first.'
      );
    return this.db.$transaction(async (tx) => {
      const result = await tx.certificate.createMany({ data: rows, skipDuplicates: true });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          action: 'certificate.issued',
          targetEntity: 'Hackathon',
          targetId: id,
          metadata: { organizationId, hackathonId: id, count: result.count },
        },
      });
      return result;
    });
  }

  @Post('hackathons/:id/certificates/:certificateId/:operation')
  @UseGuards(SessionAuthGuard)
  async change(
    @Param('id') id: string,
    @Param('certificateId') certificateId: string,
    @Param('operation') op: string,
    @CurrentUser() actor: Actor,
    @Body('reason') reason?: string
  ) {
    const { organizationId } = await this.results.assertOrganizerAccess(id, actor.id);
    if (
      !['regenerate', 'revoke'].includes(op) ||
      (reason !== undefined && (typeof reason !== 'string' || reason.length > 1000)) ||
      (op === 'revoke' && !reason?.trim())
    )
      throw new BadRequestException('Invalid operation or reason.');
    return this.db.$transaction(async (tx) => {
      const result = await tx.certificate.updateMany({
        where: {
          id: certificateId,
          entry: { resultSet: { hackathonId: id, status: 'PUBLISHED' } },
          ...(op === 'revoke' ? { revokedAt: null } : {}),
        },
        data:
          op === 'revoke'
            ? { revokedAt: new Date(), reason }
            : { revokedAt: null, reason: null, verificationId: randomUUID(), issuedAt: new Date() },
      });
      if (!result.count) throw new NotFoundException('No applicable certificate found.');
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          action: 'certificate.' + op,
          targetEntity: 'Certificate',
          targetId: certificateId,
          metadata: { organizationId, hackathonId: id, reason: reason || '' },
        },
      });
      return result;
    });
  }

  @Post('hackathons/:id/results/award')
  @UseGuards(SessionAuthGuard)
  async award(
    @Param('id') id: string,
    @CurrentUser() actor: Actor,
    @Body('submissionId') submissionId: string,
    @Body('title') title: string,
    @Body('resultSetId') resultSetId: string
  ) {
    const { organizationId } = await this.results.assertOrganizerAccess(id, actor.id);
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > 100 ||
      typeof submissionId !== 'string' ||
      typeof resultSetId !== 'string'
    )
      throw new BadRequestException('Choose a submission and an award.');
    return this.db.$transaction(async (tx) => {
      const set = await tx.resultSet.updateMany({
        where: { id: resultSetId, hackathonId: id, status: { in: ['CALCULATED', 'UNDER_REVIEW'] } },
        data: { updatedAt: new Date() },
      });
      if (!set.count) throw new ConflictException('Only provisional rankings can change.');
      const updated = await tx.resultEntry.updateMany({
        where: { resultSetId, submissionId, eligibilityStatus: 'ELIGIBLE' },
        data: { awardTitle: title.trim(), isWinner: true },
      });
      if (!updated.count) throw new NotFoundException('No eligible submission found.');
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          action: 'award.assigned',
          targetEntity: 'Submission',
          targetId: submissionId,
          metadata: { organizationId, hackathonId: id, title },
        },
      });
      return updated;
    });
  }
}
