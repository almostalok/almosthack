const { PrismaClient } = require('../apps/api/node_modules/@prisma/client');
const bcrypt = require('../apps/api/node_modules/bcrypt');
const crypto = require('node:crypto');
const { Queue } = require('../apps/api/node_modules/bullmq');
const url = new URL(process.env.DATABASE_URL);
const redis = new URL(process.env.REDIS_URL);
const owner = process.env.ALMOSTHACK_GH_OWNER;
const githubUserId = process.env.ALMOSTHACK_GH_ID;
if (
  process.env.ALMOSTHACK_LOCAL_DEMO !== '1' ||
  process.env.NODE_ENV !== 'development' ||
  url.host !== '127.0.0.1:55742' ||
  url.username !== 'localdemo' ||
  url.pathname !== '/postgres' ||
  redis.host !== '127.0.0.1:56379' ||
  !owner ||
  !githubUserId
)
  throw Error('Local profile required.');
const db = new PrismaClient();
const organizationId = '5be40000-0ac0-4000-b000-000000000001';
const hackathonId = '5be40000-0ac0-4000-a000-000000000005';
const at = (days) => new Date(Date.now() + days * 86400000);
async function lookup() {
  const queue = new Queue('github-public', {
    connection: { host: redis.hostname, port: Number(redis.port), password: redis.password },
  });
  try {
    const job = await queue.add(
      'head',
      { name: 'orbit' },
      { removeOnComplete: { age: 600 }, removeOnFail: { age: 600 } }
    );
    for (let i = 0; i < 80; i++) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      const result = await queue.getJob(job.id);
      if (result?.failedReason) break;
      const repo = result?.returnvalue;
      if (
        repo &&
        repo.full_name === owner + '/orbit' &&
        String(repo.owner.id) === githubUserId &&
        repo.private === false &&
        repo.permissions.push
      )
        return repo;
    }
    throw Error('Check GitHub worker availability and public repository access.');
  } finally {
    await queue.close();
  }
}
async function seed() {
  if (await db.hackathon.findUnique({ where: { id: hackathonId } })) {
    console.log('Existing GitHub Lab preserved.');
    return;
  }
  const repo = await lookup();
  const passwordHash = await bcrypt.hash('BuildLocal!42', 10);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(
    'aes-256-gcm',
    crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY).digest(),
    iv
  );
  const value = Buffer.concat([
    cipher.update('almosthack-local-gh:' + githubUserId),
    cipher.final(),
  ]);
  const accessTokenEncrypted = [iv, value, cipher.getAuthTag()]
    .map((b) => b.toString('hex'))
    .join(':');
  await db.$transaction(async (tx) => {
    const { id: userId } = await tx.user.create({
      data: {
        name: 'GitHub Captain',
        email: 'github@almosthack.test',
        isVerified: true,
        passwordHash,
        skills: ['TypeScript'],
      },
    });
    const role = await tx.role.findUniqueOrThrow({ where: { name: 'PARTICIPANT' } });
    await tx.userRole.create({ data: { userId, roleId: role.id } });
    await tx.gitHubAccount.create({
      data: {
        userId,
        githubUserId,
        githubUsername: owner,
        scopes: ['local:public-read'],
        accessTokenEncrypted,
      },
    });
    await tx.hackathon.create({
      data: {
        id: hackathonId,
        name: 'GitHub Lab',
        slug: 'github-lab',
        organizationId,
        visibility: 'PUBLIC',
        status: 'LIVE',
        judgingState: 'OPEN',
        description:
          'Submit a public GitHub project for review by the Open Build Collective panel.',
        registrationStartsAt: at(-14),
        registrationEndsAt: at(-3),
        startsAt: at(-2),
        endsAt: at(30),
        timezone: 'Asia/Kolkata',
        publishedAt: at(-15),
      },
    });
    await tx.hackathonConfiguration.create({
      data: {
        hackathonId,
        participationMode: 'BOTH',
        maxTeamSize: 4,
        rulesMarkdown:
          'Submit your own public project. The final submission records the latest commit on the default branch.',
      },
    });
    const { id: trackId } = await tx.hackathonTrack.create({
      data: { hackathonId, name: 'Open source', slug: 'open-source', displayOrder: 0 },
    });
    for (const [displayOrder, [name, weight]] of [
      ['Innovation', 4],
      ['Execution', 3.5],
      ['Impact', 2.5],
    ].entries()) {
      await tx.judgingCriterion.create({
        data: { hackathonId, name, weight, maxScore: 10, displayOrder },
      });
    }
    for (const login of ['judge', 'reviewer']) {
      const judge = await tx.user.findUniqueOrThrow({
        where: { email: login + '@almosthack.test' },
      });
      await tx.eventJudge.create({ data: { hackathonId, userId: judge.id } });
    }
    await tx.participantRegistration.create({
      data: { hackathonId, userId, trackId, status: 'REGISTERED', registeredAt: at(-4) },
    });
    const { id: teamId } = await tx.team.create({
      data: { hackathonId, name: 'Orbit Labs', slug: 'orbit-labs', createdByUserId: userId },
    });
    await tx.teamMember.create({ data: { teamId, userId, role: 'CAPTAIN' } });
    await tx.teamRepository.create({
      data: {
        teamId,
        providerRepositoryId: String(repo.id),
        ownerLogin: owner,
        repositoryName: repo.name,
        repositoryFullName: repo.full_name,
        repositoryUrl: repo.html_url,
        defaultBranch: repo.default_branch,
        isPrivate: false,
        status: 'CONNECTED',
        connectedAt: new Date(),
      },
    });
    await tx.submission.create({
      data: {
        teamId,
        hackathonId,
        trackId,
        title: 'Orbit',
        description: 'Review the latest release of Orbit and its public source code on GitHub.',
        demoUrl: repo.html_url,
        status: 'DRAFT',
      },
    });
  });
  console.log('GitHub Lab ready for ' + repo.full_name);
}
seed()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
