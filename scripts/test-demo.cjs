const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 960 } });
    p.setDefaultTimeout(3000);
    p.on('pageerror', (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    const url =
      process.argv[2] ||
      require('url').pathToFileURL(require('path').resolve('../Stride-Demo.html')).href;
    await p.goto(url);
    const btn = (name, l = p) => l.getByRole('button', { name, exact: true }).first().click(),
      fill = (n, v) => p.getByLabel(n).first().fill(v),
      modal = p.locator('dialog'),
      nav = async (role, page, index = 0) => {
        await p.goto(url + '#/' + role + '/' + index + '/' + page);
        await p.waitForTimeout(160);
      };
    const explore = async (selector, index, hash) => {
      await p.locator(selector).nth(index).click();
      await p.waitForURL('**#/' + hash);
      await p.locator('.ah article[data-page="' + hash.split('/').pop() + '"]').waitFor();
      await p.goto(url);
      await p.locator('.press header').waitFor();
    };
    const roles = ['0/0/overview', '1/0/workspace', '2/0/overview', '3/0/overview'];
    for (const [i, hash] of roles.entries()) await explore('.roleLines button', i, hash);
    const chapters = ['0/0/registrations', '1/0/submissions', '2/1/judging', '0/2/results'];
    for (const [i, hash] of chapters.entries()) {
      await p.locator('.chapter button').nth(i).click();
      await explore('.scene button', 0, hash);
    }
    console.log('Landing role and project links passed');
    await btn('Explore dashboard');
    await p.waitForTimeout(400);
    const role = async (i) => {
      await p.locator('header .btn').click();
      await modal.getByRole('button', { name: 'Switch', exact: true }).nth(i).click();
      await p.waitForTimeout(150);
    };
    await btn('New hackathon');
    await fill('Event name', 'Demo Day');
    await fill('Start date', '2026-12-20');
    await fill('End date', '2026-12-22');
    await btn('Save event');
    await btn('Open registration');
    await btn('Open event');
    await role(1);
    await btn('Continue');
    await p
      .locator('.item')
      .filter({ hasText: 'Demo Day' })
      .getByText('Register', { exact: true })
      .click();
    await p.locator('input[type=checkbox]').check();
    await btn('Confirm registration');
    await btn('Create team');
    await fill('Team name', 'Team X');
    await btn('Save');
    await btn('Repositories');
    await btn('Connect repository');
    await btn('Connect');
    await btn('Edit submission');
    await fill('Project title', 'Signal');
    await fill('Description', 'Social alarms');
    await btn('Save project');
    await role(0);
    await btn('Signal');
    await btn('Clear review');
    await btn('Manage event');
    await btn('Close submissions');
    await btn('Start judging');
    await role(2);
    await btn('Signal');
    await btn('Score project');
    for (const s of ['Innovation', 'Execution', 'Impact']) await fill(s, '9');
    await fill('Feedback', 'Beautiful demo');
    await btn('Submit score');
    await role(0);
    await btn('Results');
    await btn('Approve rankings');
    await btn('Approve');
    await btn('Publish results');
    await btn('Publish');
    await role(1);
    await btn('Certificates');
    await btn('View certificate');
    await p.getByText('Team X', { exact: true }).last().waitFor();
    console.log('certificate passed');
    await btn('Close');
    await p.reload();
    await btn('View certificate');
    console.log('persistence passed');
    await btn('Close');
    await btn('Demo tour', p.locator('header'));
    await modal.getByText('Score a project').click();
    await modal.getByRole('button', { name: 'Open' }).nth(3).click();
    await btn('Review');
    await btn('Score project');
    for (const s of ['Innovation', 'Execution', 'Impact']) await fill(s, '10');
    await fill('Feedback', 'Great!');
    await btn('Submit score');
    await role(0);
    await btn('Results');
    await btn('Approve rankings');
    await btn('Approve');
    await btn('Publish results');
    await btn('Publish');
    console.log('seeded flow passed');
    await role(3);
    await btn('Users');
    await btn('Suspend');
    await role(0);
    await p.getByText(/This account is suspended/).waitFor();
    await role(3);
    await btn('Settings');
    await btn('Reset demo');
    await btn('Restore sample data');
    console.log('admin and reset passed');
    await nav(0, 'configuration');
    await btn('Require approval');
    await nav(1, 'discover');
    await btn('Register');
    await p.locator('input[type=checkbox]').check();
    await btn('Confirm registration');
    await p.getByText('Awaiting organizer approval.').waitFor();
    await nav(0, 'registrations');
    await btn('Accept');
    await nav(1, 'teams');
    await btn('Create team');
    await fill('Team name', 'New team');
    await btn('Save');
    await btn('Invite member');
    await btn('Send invitation');
    await btn('Respond as invitee');
    await btn('Accept', modal);
    await p.getByText('Accepted', { exact: true }).first().waitFor();
    await nav(0, 'announcements');
    await btn('Schedule');
    await fill('Message', 'A scheduled announcement');
    await fill('Publish at', '2032-01-01T10:00');
    await btn('Schedule post');
    await p.getByText('A scheduled announcement', { exact: true }).waitFor();
    await btn('Cancel');
    await nav(0, 'overview');
    await btn('All submissions');
    await p.locator('.filter').fill('Orbit AI');
    await btn('Review');
    await btn('Manage reviewers');
    await btn('Add reviewer');
    await nav(2, 'judging');
    const scoreProject = async (value) => {
      await p.locator('.filter').fill('Orbit AI');
      await btn('Review');
      await btn('Score project');
      for (const s of ['Innovation', 'Execution', 'Impact']) await fill(s, value);
      await fill('Feedback', 'Reviewed');
      await btn('Submit score');
    };
    await scoreProject('8');
    await p.getByLabel('Review as').selectOption('Nadia Chen');
    await scoreProject('10');
    await nav(0, 'overview');
    await btn('All submissions');
    await p.locator('.filter').fill('Orbit AI');
    await btn('Review');
    await modal.getByText(/Weighted average · 90.0/).waitFor();
    await btn('Close');
    await nav(0, 'certificates', 2);
    await btn('Revoke');
    await btn('Revoke', modal);
    await btn('Verify certificate');
    await fill('Certificate ID', 'AH-3-101');
    await btn('Verify');
    await modal.getByText('Revoked').waitFor();
    await btn('Close');
    console.log('Approval, invitation, scheduling, multiple judges and certificate lookup passed');
    await p.setViewportSize({ width: 390, height: 844 });
    let count = 0;
    for (const [r, pages] of [
      'overview hackathons organizations analytics registrations teams submissions integrity judges judging results certificates announcements tracks rules configuration audit-log settings profile notifications',
      'workspace discover teams repositories submissions rules tracks announcements leaderboard certificates',
      'overview hackathons judging rules tracks announcements leaderboard',
      'overview users organizations hackathons analytics audit-log',
    ].entries()) {
      for (const page of pages.split(' ')) {
        await nav(r, page);
        const width = await p.evaluate(() => document.documentElement.scrollWidth);
        if (width > 390) throw Error('overflow ' + r + ' ' + page);
        if (!(await p.locator('article h1').count())) throw Error(page);
        count++;
      }
    }
    console.log(count + ' mobile routes');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
