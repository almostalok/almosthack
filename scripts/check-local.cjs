// Read-only browser checks of the seeded app. No reviews or invitations are consumed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = 'http://localhost:3000';
const event = '/hackathons/5be40000-0ac0-4000-a000-000000000001';
const cases = [
  ['Participant', 'Civic Lens', ['/certificates', '/results', '/judging-status', '/repositories']],
  ['Teammate', 'Accept & Join', []],
  [
    'Organizer',
    'Buildspace Sprint',
    [
      '/hackathons',
      ...[
        'registrations',
        'teams',
        'submissions',
        'judging',
        'results',
        'certificates',
        'announcements',
        'analytics',
        'integrity',
        'audit-logs',
      ].map((x) => event + '/' + x),
    ],
  ],
  ['Judge', 'Orbit AI', []],
  ['Admin', 'Open Build Collective', ['/organizations', '/hackathons']],
  ['Second judge', 'Project reviews', []],
];
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const issues = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(12000);
    page.on('pageerror', (e) => issues.push([page.url(), e.message.slice(0, 180)]));
    page.on('response', (r) => {
      if (r.status() === 404 && r.url().endsWith(event + '/results')) return;
      if (r.status() >= 400 && r.url().includes(':4000/') && !r.url().endsWith('/auth/me'))
        issues.push([r.status(), r.url()]);
    });
    for (const [role, target, paths] of cases) {
      try {
        await page.goto(base + '/local-demo');
        const pick = page
          .locator('button.local-choice')
          .filter({ has: page.getByText(role, { exact: true }) });
        await pick.click();
        await page.waitForURL((u) => !u.pathname.startsWith('/local-demo'));
        await page.waitForLoadState('networkidle');
        if (role === 'Participant')
          await page.locator('.workspaceTabs button').filter({ hasText: 'Submission' }).click();
        if (role === 'Teammate')
          await page.getByRole('button', { name: 'Review invitation' }).click();
        const body =
          (await page.locator('body').innerText()) +
          ' ' +
          ((await page.locator('#sub-title').count())
            ? await page.locator('#sub-title').inputValue()
            : '');
        if (role === 'Participant')
          assert.ok(
            await page.getByRole('button', { name: 'Submit Project', exact: true }).isEnabled(),
            'Submission is disabled'
          );
        console.log(
          role,
          page.url().slice(base.length),
          body.includes(target),
          body.slice(0, 55).replaceAll('\n', ' ')
        );
        assert.ok(body.includes(target), 'Expected ' + target);
        assert.ok(body.includes('Switch account'), 'Missing account switcher');
        for (const p of paths) {
          await page.goto(base + p, { waitUntil: 'networkidle' });
          const content = (
            await page
              .locator('#main-content')
              .innerText({ timeout: 3500 })
              .catch(() => '')
          ).replaceAll('\n', ' ');
          console.log(p.split('/').pop(), content.slice(0, 115));
          if (
            content.length < 8 ||
            /something went wrong|application error|failed to load/i.test(content)
          )
            issues.push([p, content.slice(0, 110)]);
        }
      } catch (e) {
        issues.push([
          role,
          e.message.slice(0, 180),
          (await page.locator('body').innerText()).slice(-160),
        ]);
      }
    }
    console.log('Issues', JSON.stringify(issues));
    if (issues.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
