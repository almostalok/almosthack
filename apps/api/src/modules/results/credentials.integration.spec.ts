import { EventOperationsController } from './event-operations.controller';
import { AnalyticsController } from './analytics.controller';
import { PrismaService } from '../../database/prisma.service';
import { ResultsService } from './results.service';
import { CredentialsController } from './credentials.controller';
import { randomUUID } from 'node:crypto';
import { AnnouncementsService } from '../announcements/announcements.service';
import { NotificationsService } from '../notifications/notifications.service';
const suite = process.env.ALMOSTHACK_TEST_DATABASE === 'isolated' ? describe : describe.skip;
suite('PostgreSQL event lifecycle', () => {
  const db = new PrismaService();
  const controller = new CredentialsController(db, new ResultsService(db));
  const id = randomUUID(),
    date = new Date();
  afterAll(async () => {
    await db.$disconnect();
  });
  it('checks access, pending results, duplicate issuance, rotation and revocation', async () => {
    const owner = await db.user.create({ data: { email: id + '@test.invalid', name: 'Alex' } });
    const member = await db.user.create({
      data: { email: id + '-member@test.invalid', name: 'Kim' },
    });
    const org = await db.organization.create({
      data: {
        name: 'QA',
        slug: id,
        members: {
          create: [
            { userId: owner.id, role: 'OWNER' },
            { userId: member.id, role: 'MEMBER' },
          ],
        },
      },
    });
    const event = await db.hackathon.create({
      data: {
        organizationId: org.id,
        name: 'Demo',
        slug: id,
        registrationStartsAt: date,
        registrationEndsAt: date,
        startsAt: date,
        endsAt: date,
      },
    });
    const ann = await db.announcement.create({
      data: {
        organizationId: org.id,
        hackathonId: event.id,
        authorId: owner.id,
        title: 'Hello',
        body: 'Announcement',
        status: 'SCHEDULED',
        scheduledAt: date,
        recipientScope: 'ALL_ORGANIZERS',
      },
    });
    const scheduler = new AnnouncementsService(db, new NotificationsService(db));
    await scheduler.publishDue();
    await scheduler.publishDue();
    expect(
      await db.notification.count({
        where: { idempotencyKey: 'announcement_' + ann.id + '_' + owner.id },
      })
    ).toEqual(1);
    const ops = new EventOperationsController(db, new ResultsService(db));
    const registration = await db.participantRegistration.create({
      data: { hackathonId: event.id, userId: member.id },
    });
    await expect(ops.roster(event.id, member)).rejects.toMatchObject({ status: 403 });
    await ops.change(event.id, 'registration', owner, {
      ids: [registration.id],
      status: 'WAITLISTED',
    });
    expect((await ops.roster(event.id, owner)).unassigned).toHaveLength(0);
    await ops.change(event.id, 'registration', owner, {
      ids: [registration.id],
      status: 'REGISTERED',
    });
    const team = await ops.change(event.id, 'create', owner, {
      name: 'Signal',
      captainName: member.email,
    });
    await ops.change(event.id, 'lock', owner, { teamId: team.id });
    await expect(
      ops.change(event.id, 'dissolve', owner, { teamId: team.id })
    ).rejects.toMatchObject({ status: 409 });
    await ops.change(event.id, 'add-judge', owner, { email: owner.email });
    expect((await ops.panel(event.id, owner)).judges).toHaveLength(1);
    const sub = await db.submission.create({
      data: { hackathonId: event.id, teamId: team.id, title: 'Orbit' },
    });
    const analytics = new AnalyticsController(db, new ResultsService(db));
    expect((await analytics.get(event.id, owner.id)).teamSizeDistribution[0].count).toEqual(1);
    await expect(analytics.get(event.id, member.id)).rejects.toMatchObject({ status: 403 });
    const set = await db.resultSet.create({
      data: {
        hackathonId: event.id,
        inputFingerprint: id,
        entries: { create: { teamId: team.id, submissionId: sub.id, score: 90, rank: 1 } },
      },
    });
    await expect(controller.list(event.id, member)).rejects.toMatchObject({ status: 403 });
    await expect(controller.issue(event.id, owner, 'ALL')).rejects.toMatchObject({ status: 409 });
    await controller.award(event.id, owner, sub.id, 'Best prototype', set.id);
    await db.resultSet.update({ where: { id: set.id }, data: { status: 'PUBLISHED' } });
    await expect(
      controller.award(event.id, owner, sub.id, 'Different title', set.id)
    ).rejects.toMatchObject({ status: 409 });
    await controller.issue(event.id, owner, 'ALL');
    await expect(controller.issue(event.id, owner, 'ALL')).rejects.toMatchObject({ status: 409 });
    const [cert] = await controller.mine(member);
    expect(cert.title).toBe('Best prototype');
    expect(await controller.mine(owner)).toEqual([]);
    const publicData = await controller.verify(cert.verificationId);
    expect(publicData).not.toHaveProperty('participantEmail');
    await controller.change(event.id, cert.id, 'revoke', owner, 'Correction');
    expect((await controller.verify(cert.verificationId)).status).toBe('REVOKED');
    await controller.change(event.id, cert.id, 'regenerate', owner);
    await expect(controller.verify(cert.verificationId)).rejects.toMatchObject({ status: 404 });
    expect((await controller.mine(member))[0].verificationId).not.toEqual(cert.verificationId);
  }, 30000);
});
