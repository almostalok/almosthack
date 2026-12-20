const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = 'http://localhost:3000';
const api = 'http://localhost:4000';
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(16000);
    page.on('pageerror', (e) => console.error(e.message.slice(0, 120)));
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.url().endsWith('/auth/me'))
        console.log(r.status(), new URL(r.url()).pathname);
    });
    await page.goto(base + '/local-demo');
    await page.locator('button.local-choice').filter({ hasText: 'GitHub captain' }).click();
    await page.waitForURL(base + '/repositories');
    const lab = page.locator('section').filter({ hasText: 'GitHub Lab · Orbit Labs' }).last();
    const link = lab.locator('a[href*="/commit/"]');
    await link.waitFor();
    const commit = await link.getAttribute('href');
    assert.match(commit, /^https:\/\/github\.com\/almostalok\/orbit\/commit\/[a-f0-9]{40}$/);
    console.log('GitHub captain', commit);
    const response = page.waitForResponse((r) => r.url().endsWith('/repository/head'));
    await lab.getByText('Refresh commit').click();
    assert.equal((await response).status(), 200);
    const enqueue = await page.request.post(api + '/api/v1/infrastructure-test/enqueue', {
      data: { message: 'AlmostHack local readiness' },
    });
    assert.ok(enqueue.ok(), 'Enqueue status ' + enqueue.status());
    const result = await enqueue.json();
    console.log('Enqueued job', result.jobId || result.data?.jobId);
    await lab.getByText('Open workspace', { exact: false }).click();
    await page.waitForURL('**/hackathons/*/workspace');
    await page.waitForLoadState('networkidle');
    await page.locator('.workspaceTabs button').filter({ hasText: 'Submission' }).click();
    assert.equal(await page.locator('#sub-title').inputValue(), 'Orbit');
    assert.ok(await page.getByRole('button', { name: 'Submit Project', exact: true }).isEnabled());
    console.log('Orbit draft ready, submit enabled. No submission made.');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 500));
  process.exitCode = 1;
});
