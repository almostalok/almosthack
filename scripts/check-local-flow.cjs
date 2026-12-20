// Exercise the live APIs against a throwaway copy, never the presenter's database.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const db = new URL(process.env.DATABASE_URL);
assert.ok(
  db.host === '127.0.0.1:55743' ||
    (db.host === '127.0.0.1:55742' &&
      db.searchParams.getAll('schema').length === 1 &&
      /^ghcheck_[a-f0-9]{32}$/.test(db.searchParams.get('schema')))
);
assert.equal(process.env.ALMOSTHACK_TEST_DATABASE, 'isolated');
const base = 'http://127.0.0.1:4401';
const id = '5be40000-0ac0-4000-a000-000000000001',
  event = '/hackathons/' + id;
const api = spawn(process.execPath, ['dist/main.js'], {
  cwd: 'apps/api',
  windowsHide: true,
  env: { ...process.env, PORT: '4401' },
  stdio: 'ignore',
});
async function signIn(name) {
  const auth = await fetch(base + '/api/v1/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: name + '@almosthack.test', password: 'BuildLocal!42' }),
  });
  assert.ok(auth.ok, name + ' login failure');
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  return async (route, body) => {
    const response = await fetch(base + '/api/v1' + route, {
      method: body ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await response.json();
    if (!response.ok)
      throw new Error(
        [name, route, response.status, JSON.stringify(json.error).slice(0, 270)].join(' ')
      );
    return json.data ?? json;
  };
}
async function test() {
  for (let i = 0; i < 180; i++) {
    if (api.exitCode !== null) throw Error('Server exited');
    try {
      if ((await fetch(base + '/health/live')).ok) break;
    } catch {}
    await wait(250);
  }
  const member = await signIn('teammate'),
    participant = await signIn('participant'),
    host = await signIn('organizer');
  const [invitation] = await member(event + '/teams/my-invitations');
  await member('/invitations/' + invitation.id + '/accept', {});
  const team = await participant(event + '/teams/me');
  assert.equal(team.memberCount, 2);
  const draft = await participant('/teams/' + team.id + '/submission');
  const final = await participant('/submissions/' + draft.id + '/finalize', {});
  assert.equal(final.status, 'FINALIZED');
  console.log('Joined, captured sample commit and finalized Civic Lens');
  const panel = await host(event + '/operations/panel');
  for (const judge of panel.judges)
    await host('/submissions/' + draft.id + '/judges', {
      submissionId: draft.id,
      judgeUserId: judge.id,
    });
  for (const name of ['judge', 'reviewer']) {
    const judge = await signIn(name);
    const criteria = await judge(event + '/judging-criteria');
    const assignments = await judge('/judge-assignments');
    for (const a of assignments.filter((x) => x.status === 'ASSIGNED')) {
      await judge('/judge-assignments/' + a.id + '/evaluation/submit', {
        scores: criteria.map((c, i) => ({ criterionId: c.id, score: 9 - i })),
        generalFeedback:
          'Clear implementation. Add a keyboard navigation test to the next release.',
      });
    }
  }
  console.log('Both judges submitted their outstanding reviews');
  for (const action of ['calculate', 'approve', 'publish']) {
    await host(event + '/results/' + action, {});
    console.log('Results', action);
  }
  await host(event + '/certificates/issue', { type: 'ALL' });
  const list = await member('/me/certificates');
  const cert = list.find((c) => c.hackathonId === id);
  assert.ok(cert);
  assert.equal((await member('/verify/' + cert.verificationId)).status, 'ISSUED');
  assert.equal((await member(event + '/operations/feedback'))[0].completedEvaluations, 2);
  console.log('Published feedback and certificate verification passed');
  if (process.env.ALMOSTHACK_GH_OWNER) {
    const lab = '/hackathons/5be40000-0ac0-4000-a000-000000000005';
    const captain = await signIn('github');
    const team = await captain(lab + '/teams/me');
    const current = await captain('/teams/' + team.id + '/repository/head');
    const project = await captain('/teams/' + team.id + '/submission');
    const final = await captain('/submissions/' + project.id + '/finalize', {});
    assert.equal(final.status, 'FINALIZED');
    assert.equal(final.commitSha, current.sha);
    console.log('GitHub Lab finalized at', final.commitSha);
    const panel = await host(lab + '/operations/panel');
    const criteria = await host(lab + '/judging-criteria');
    for (const j of panel.judges) {
      await host('/submissions/' + project.id + '/judges', {
        submissionId: project.id,
        judgeUserId: j.id,
      });
    }
    for (const name of ['judge', 'reviewer']) {
      const judge = await signIn(name);
      const tasks = await judge('/judge-assignments');
      const task = tasks.find((t) => t.status === 'ASSIGNED');
      await judge('/judge-assignments/' + task.id + '/evaluation/submit', {
        scores: criteria.map((c) => ({ criterionId: c.id, score: 8 })),
        generalFeedback: 'Clear project description and a verifiable GitHub commit.',
      });
    }
    console.log('Both judges evaluated Orbit.');
    for (const action of ['calculate', 'approve', 'publish'])
      await host(lab + '/results/' + action, {});
    await host(lab + '/certificates/issue', { type: 'ALL' });
    const cert = (await captain('/me/certificates')).find((c) => lab.endsWith(c.hackathonId));
    assert.equal((await captain('/verify/' + cert.verificationId)).status, 'ISSUED');
    console.log('GitHub Lab results published and certificate verified.');
  }
}
test()
  .catch((e) => {
    process.exitCode = 1;
    console.error(e.message);
  })
  .finally(() => api.kill());
