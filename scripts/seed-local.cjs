// Only the dedicated, loopback demo cluster created by local-demo.ps1.
const { PrismaClient } = require('../apps/api/node_modules/@prisma/client');
const bcrypt = require('../apps/api/node_modules/bcrypt');
const crypto = require('node:crypto');
const url = new URL(process.env.DATABASE_URL);
if (
  process.env.ALMOSTHACK_LOCAL_DEMO !== '1' ||
  process.env.NODE_ENV !== 'development' ||
  (url.host !== '127.0.0.1:55742' &&
    !(process.env.ALMOSTHACK_TEST_DATABASE === 'isolated' && url.host === '127.0.0.1:55743')) ||
  url.username !== 'localdemo' ||
  url.pathname !== '/postgres'
)
  throw Error('Refusing to seed outside the local demo cluster.');
const db = new PrismaClient();
const organizationId = '5be40000-0ac0-4000-b000-000000000001';
const at = (days) => new Date(Date.now() + days * 86400000);
const digest = (text) => crypto.createHash('sha256').update(text).digest();
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
function fixtureToken() {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', digest(process.env.ENCRYPTION_KEY), iv);
  const value = Buffer.concat([c.update('almosthack-fixture-only'), c.final()]);
  return [iv, value, c.getAuthTag()].map((b) => b.toString('hex')).join(':');
}
const accounts = [
  ['admin', 'Isha Mehta', 'ADMIN'],
  ['organizer', 'Maya Shah', 'ORGANIZER'],
  ['judge', 'Rohan Kapoor', 'JUDGE'],
  ['reviewer', 'Priya Sen', 'JUDGE'],
  ['participant', 'Ananya Rao'],
  ['teammate', 'Dev Patel'],
  ...[
    'Arjun Das',
    'Sara Kim',
    'Nila Ray',
    'Neil Chen',
    'Riya Bose',
    'Sam Rivera',
    'Anish Roy',
    'Leah Park',
    'Nikhil Jain',
    'Amelia Cruz',
    'Harper Liu',
    'Aaron Bell',
    'Meera George',
    'Daniel Tan',
    'Asha Ram',
    'Jaya Sethi',
    'Luke King',
    'Rohit Arora',
    'Reva Paul',
    'Adam James',
    'Kevin Singh',
    'Audrey Roy',
    'Mira Lim',
    'Zara Khan',
  ].map((name, i) => ['builder' + i, name]),
];
async function seed(tx) {
  if (await tx.organization.findUnique({ where: { id: organizationId } })) {
    console.log('Existing demo data preserved.');
    return;
  }
  if (await tx.user.count()) throw Error('Database contains unrelated users.');
  const users = {},
    roles = {};
  for (const name of ['ADMIN', 'ORGANIZER', 'JUDGE', 'PARTICIPANT']) {
    roles[name] = await tx.role.upsert({ where: { name }, update: {}, create: { name } });
  }
  for (const [key, name, role = 'PARTICIPANT'] of accounts) {
    const user = await tx.user.create({
      data: {
        name,
        email: key + '@almosthack.test',
        isVerified: true,
        passwordHash: await bcrypt.hash(
          key.startsWith('builder') ? crypto.randomUUID() : 'BuildLocal!42',
          10
        ),
        college: 'City Institute of Technology',
        branch: 'Computer Science',
        graduationYear: new Date().getFullYear() + 1,
        skills:
          role === 'PARTICIPANT' ? ['TypeScript', 'Design', 'Python'] : ['Product', 'Engineering'],
        bio: 'Open Build Collective · ' + role.toLowerCase(),
        createdAt: at(-80),
      },
    });
    users[key] = user;
    await tx.userRole.create({ data: { userId: user.id, roleId: roles[role].id } });
    if (role === 'PARTICIPANT')
      await tx.gitHubAccount.create({
        data: {
          userId: user.id,
          githubUserId: 'local-' + key,
          githubUsername: 'demo-' + key,
          accessTokenEncrypted: fixtureToken(),
        },
      });
  }
  await tx.organization.create({
    data: {
      id: organizationId,
      name: 'Open Build Collective',
      slug: 'open-build',
      description: 'Community hackathons for students building accessible public tools.',
      createdAt: at(-75),
    },
  });
  for (const [account, role] of [
    ['admin', 'OWNER'],
    ['organizer', 'ADMIN'],
    ['judge', 'MEMBER'],
    ['reviewer', 'MEMBER'],
  ])
    await tx.organizationMember.create({
      data: { organizationId, userId: users[account].id, role },
    });
  const judgeIds = [users.judge.id, users.reviewer.id];
  const projects = [
    [
      'Studio North',
      'Civic Lens',
      'Map street accessibility issues and prioritize repairs with a neighborhood dashboard.',
    ],
    [
      'Skyline',
      'Orbit AI',
      'Turn satellite images into weekly urban tree coverage reports for city planners.',
    ],
    [
      'Loop Lab',
      'Second Serve',
      'Connect surplus food from campus cafeterias with nearby volunteer kitchens.',
    ],
    [
      'Night Shift',
      'Last Mile',
      'Suggest walkable transit routes based on lighting, access and live service hours.',
    ],
    [
      'Common Ground',
      'Waterline',
      'Track local water use and flag leaks from community meter readings.',
    ],
    [
      'Rainmakers',
      'Rain Atlas',
      'Visualize rainfall and drainage data to help residents plan around flooding.',
    ],
    [
      'Paper Planes',
      'Open Shelf',
      'Find and reserve textbooks across a network of university libraries.',
    ],
    [
      'Field Notes',
      'Signal Garden',
      'Collect and visualize low-cost environmental sensor data from public parks.',
    ],
  ];
  for (const [index, name, status, start, end] of [
    [2, 'Hack the City', 'COMPLETED', -35, -24],
    [1, 'Buildspace Sprint', 'LIVE', -6, 14],
    [3, 'Launch Week', 'PUBLISHED', 15, 22],
    [4, 'Open Source Weekend', 'DRAFT', 30, 32],
  ]) {
    const id = '5be40000-0ac0-4000-a000-00000000000' + index;
    const live = index === 1,
      done = index === 2,
      draft = index === 4;
    const publishedAt = at(start - 24);
    await tx.hackathon.create({
      data: {
        id,
        name,
        organizationId,
        slug: slug(name),
        visibility: draft ? 'PRIVATE' : 'PUBLIC',
        status,
        description: live
          ? 'Build useful tools for everyday life. Finalize a team project and get feedback from the judging panel.'
          : done
            ? 'Projects for greener, more connected neighborhoods.'
            : 'Bring a community project from first idea to working prototype.',
        registrationStartsAt: at(start - 21),
        registrationEndsAt: at(start - 1),
        startsAt: at(start),
        endsAt: at(end),
        timezone: 'Asia/Kolkata',
        createdAt: at(start - 28),
        publishedAt: draft ? null : publishedAt,
        completedAt: done ? at(end) : null,
        judgingState: done ? 'CLOSED' : 'OPEN',
      },
    });
    const hackathonId = id;
    await tx.hackathonConfiguration.create({
      data: {
        hackathonId,
        participationMode: 'BOTH',
        maxTeamSize: 4,
        rulesMarkdown:
          '## Build together\nTeams may include up to four people. Submit your own work, cite any open source dependencies and include a working demo.\n\n## Review\nInnovation counts for 40%, execution for 35% and impact for 25%.',
      },
    });
    const tracks = [],
      criteria = [];
    for (const [i, label] of ['Civic technology', 'Climate action', 'Open innovation'].entries()) {
      const track = await tx.hackathonTrack.create({
        data: {
          hackathonId,
          name: label,
          slug: slug(label),
          displayOrder: i,
          description: [
            'Improve access to public services.',
            'Help people measure and reduce their footprint.',
            'Build a tool that makes daily work easier.',
          ][i],
        },
      });
      tracks.push(track);
      await tx.hackathonChallenge.create({
        data: {
          trackId: track.id,
          name: ['A city for everyone', 'Lower waste', 'Open knowledge'][i],
          slug: 'challenge-' + i,
          problemStatement: track.description,
          status: 'PUBLISHED',
        },
      });
    }
    for (const [label, weight, description] of [
      ['Innovation', 4, 'How original is the approach?'],
      ['Execution', 3.5, 'Does the prototype work reliably?'],
      ['Impact', 2.5, 'Who benefits and how much?'],
    ])
      criteria.push(
        await tx.judgingCriterion.create({
          data: {
            hackathonId,
            name: label,
            weight,
            description,
            maxScore: 10,
            displayOrder: criteria.length,
          },
        })
      );
    if (draft) continue;
    for (const userId of judgeIds) await tx.eventJudge.create({ data: { hackathonId, userId } });
    const people = [
      users.participant,
      users.teammate,
      ...accounts.slice(6).map(([key]) => users[key]),
    ];
    const enrolled = index === 3 ? people.slice(2, 15) : people;
    for (const [i, person] of enrolled.entries())
      await tx.participantRegistration.create({
        data: {
          hackathonId,
          userId: person.id,
          trackId: tracks[Math.floor(i / 2) % 3].id,
          registeredAt: at(
            index === 3 ? -5 + i / 3 : live && i === 0 ? -7.1 : start - 18 + i * 0.4
          ),
          status: !done && i === enrolled.length - 1 ? 'WAITLISTED' : 'REGISTERED',
        },
      });
    const actorId = users.organizer.id,
      actorEmail = users.organizer.email;
    await tx.auditLog.create({
      data: {
        actorId,
        actorEmail,
        action: 'hackathon.published',
        targetEntity: 'Hackathon',
        targetId: id,
        metadata: { organizationId, hackathonId },
        createdAt: publishedAt,
      },
    });
    const title = live
      ? 'Demo submissions are open'
      : done
        ? 'Results and certificates are available'
        : 'Registration is open';
    const body = live
      ? 'Include a project description, demo link and repository before finalizing.'
      : done
        ? 'Visit the leaderboard to see placements and judge feedback.'
        : 'Register now and invite your teammates to the event.';
    await tx.announcement.create({
      data: {
        hackathonId,
        organizationId,
        authorId: actorId,
        title,
        body,
        status: 'PUBLISHED',
        publishedAt: at(done ? -23 : -1),
        recipientScope: 'ALL_PARTICIPANTS',
      },
    });
    for (const key of ['participant', 'teammate', 'admin', 'organizer', 'judge', 'reviewer'])
      await tx.notification.create({
        data: {
          userId: users[key].id,
          organizationId,
          hackathonId,
          title,
          body,
          type: 'ANNOUNCEMENT',
          deliveryStatus: 'DELIVERED',
          createdAt: at(done ? -23 : -1),
        },
      });
    if (index === 3) continue;
    const set = done
      ? await tx.resultSet.create({
          data: {
            hackathonId,
            status: 'PUBLISHED',
            inputFingerprint: digest('hack-the-city').toString('hex'),
            calculatedAt: at(-23.8),
            approvedAt: at(-23.5),
            approvedByUserId: actorId,
            publishedAt: at(-23),
            publishedByUserId: actorId,
          },
        })
      : null;
    for (const [i, [teamName, project, description]] of projects.entries()) {
      const captain = people[i * 2],
        mate = people[i * 2 + 1],
        trackId = tracks[i % 3].id;
      const members = live && i === 0 ? [captain] : [captain, mate];
      const team = await tx.team.create({
        data: {
          hackathonId,
          name: teamName,
          slug: slug(teamName),
          createdByUserId: captain.id,
          createdAt: at(start - 1),
          locked: done,
        },
      });
      const teamId = team.id;
      for (const m of members)
        await tx.teamMember.create({
          data: {
            teamId,
            userId: m.id,
            role: m === captain ? 'CAPTAIN' : 'MEMBER',
            joinedAt: at(start - 1),
          },
        });
      if (live && i === 0)
        await tx.teamInvitation.create({
          data: { teamId, inviteeUserId: mate.id, invitedByUserId: captain.id, expiresAt: at(12) },
        });
      const label = done
        ? [
            'Park Pulse',
            'Leaf Index',
            'Kitchen Share',
            'Trackwalk',
            'Meter Map',
            'Storm Flow',
            'Read Together',
            'Air Garden',
          ][i]
        : project;
      const repoName = slug(label),
        providerRepositoryId = String(digest(repoName).readUInt32BE());
      const repo = await tx.teamRepository.create({
        data: {
          teamId,
          providerRepositoryId,
          ownerLogin: 'demo',
          repositoryName: repoName,
          repositoryFullName: 'demo/' + repoName,
          repositoryUrl: 'http://localhost:3000/local-demo?repo=' + repoName,
          defaultBranch: 'main',
          status: 'CONNECTED',
          connectedAt: at(start),
        },
      });
      const editing = live && i === 0,
        submittedAt = at(done ? end - 4 + i / 4 : -5 + i / 2),
        commitSha = digest('local-source-' + providerRepositoryId)
          .toString('hex')
          .slice(0, 40);
      const submission = await tx.submission.create({
        data: {
          teamId,
          hackathonId,
          trackId,
          title: label,
          description,
          demoUrl: 'http://localhost:3000/local-demo?repo=' + repoName,
          createdAt: at(start + 0.5),
          status: editing ? 'DRAFT' : 'FINALIZED',
          ...(editing
            ? {}
            : {
                repositoryId: repo.id,
                commitSha,
                snapshotBranch: 'main',
                snapshotCapturedAt: submittedAt,
                submittedAt,
                finalizedAt: submittedAt,
              }),
        },
      });
      if (editing) continue;
      const submissionId = submission.id;
      await tx.auditLog.create({
        data: {
          actorId: captain.id,
          actorEmail: captain.email,
          action: 'submission.submitted',
          targetEntity: 'Submission',
          targetId: submissionId,
          metadata: { organizationId, hackathonId, teamId, submissionId, commitSha },
          createdAt: submittedAt,
        },
      });
      await tx.integrityAnalysis.create({
        data: {
          submissionId,
          hackathonId,
          repositoryId: repo.id,
          commitSha,
          status: 'COMPLETED',
          startedAt: submittedAt,
          completedAt: submittedAt,
        },
      });
      let score = 0;
      const avg = [0, 0, 0];
      for (const [j, judgeUserId] of judgeIds.entries()) {
        const pending = live && i === 1 && j === 0;
        const assignedAt = at(done ? -25 : pending ? -0.1 : -1.2 + i / 10);
        const completedAt = at(done ? -24.5 : -0.4);
        const assignment = await tx.judgeAssignment.create({
          data: {
            submissionId,
            hackathonId,
            judgeUserId,
            assignedByUserId: actorId,
            assignedAt,
            createdAt: assignedAt,
            status: pending ? 'ASSIGNED' : 'COMPLETED',
            completedAt: pending ? null : completedAt,
          },
        });
        if (pending) continue;
        const points = [
          10 - Math.floor(i / 2) - j,
          9 - Math.floor((i + 1) / 2),
          9 - Math.floor(i / 3) + j,
        ];
        const totalScore = points.reduce((sum, n, k) => sum + n * criteria[k].weight, 0);
        score += totalScore / 2;
        const evaluation = await tx.judgeEvaluation.create({
          data: {
            assignmentId: assignment.id,
            submissionId,
            judgeUserId,
            totalScore,
            status: 'SUBMITTED',
            submittedAt: completedAt,
            generalFeedback: j
              ? 'Strong demo. Show how the team plans to measure adoption with a pilot group.'
              : 'Clear user journey and a coherent implementation. Test the empty and error states with new users.',
          },
        });
        for (const [k, criterion] of criteria.entries()) {
          avg[k] += points[k] / 2;
          await tx.evaluationScore.create({
            data: { evaluationId: evaluation.id, criterionId: criterion.id, score: points[k] },
          });
        }
      }
      if (done) {
        const entry = await tx.resultEntry.create({
          data: {
            resultSetId: set.id,
            submissionId,
            teamId,
            trackId,
            score,
            rank: i + 1,
            eligibilityStatus: 'ELIGIBLE',
            judgeCount: 2,
            isWinner: i === 0,
            awardTitle: i === 0 ? 'Overall winner' : null,
            scoreBreakdown: {
              judgeCount: 2,
              rawAveragePercentage: score,
              finalScore: score,
              criteria: criteria.map((c, k) => ({
                criterionId: c.id,
                criterionName: c.name,
                weight: c.weight,
                maxScore: 10,
                averageScore: avg[k],
              })),
            },
          },
        });
        for (const person of members)
          await tx.certificate.create({
            data: {
              entryId: entry.id,
              userId: person.id,
              issuedAt: at(-22),
              participantName: person.name,
              teamName,
              hackathonName: name,
              title: entry.awardTitle || 'Certificate of participation',
              type: i === 0 ? 'WINNER' : 'PARTICIPATION',
            },
          });
      }
    }
  }
  console.log('Seeded 4 events, 16 teams and 6 playable accounts.');
}
db.$transaction(seed, { timeout: 90000 })
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
