// Run from the repository root with a freshly migrated throwaway database.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: wait } = require('node:timers/promises');
const assert = require('node:assert/strict');
const path = require('node:path');
const services = [];
const web = 'http://localhost:3305';
const api = 'http://localhost:4000/api/v1';
async function start(dir, args, url, env) {
  const server = spawn(process.execPath, args, {
    cwd: path.resolve(dir),
    windowsHide: true,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  services.push(server);
  let errors = '';
  server.stdout.on('data', (buf) => {
    errors = (errors + buf).slice(-1500);
  });
  server.stderr.on('data', (buf) => {
    errors = (errors + buf).slice(-1500);
  });
  for (let i = 0; i < 200; i++) {
    if (server.exitCode !== null) break;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (res.ok && server.exitCode === null) return;
    } catch {}
    await wait(250);
  }
  throw Error(
    dir +
      ' failed to start (exit ' +
      server.exitCode +
      ') ' +
      errors
        .replaceAll(process.env.DATABASE_URL, '[database]')
        .replaceAll(new URL(process.env.DATABASE_URL).password, '[redacted]')
  );
}
let browser, page;
async function run() {
  if (
    process.env.ALMOSTHACK_TEST_DATABASE !== 'isolated' ||
    !/^postgres(ql)?:\/\/[^/]+@(127\.0\.0\.1|localhost):\d+\//.test(process.env.DATABASE_URL || '')
  )
    throw Error('An isolated local PostgreSQL database is required.');
  await start('apps/api', ['dist/main.js'], 'http://127.0.0.1:4000/health/live', {
    NODE_ENV: 'test',
    PORT: '4000',
    CORS_ORIGIN: web,
    SESSION_SECRET: randomUUID(),
    ENCRYPTION_KEY: randomUUID(),
  });
  await start(
    'apps/web',
    ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3305'],
    'http://127.0.0.1:3305',
    { NODE_ENV: 'production' }
  );
  console.log('Built servers started');
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const token = randomUUID().slice(0, 8);
  const title = 'Open Build ' + token;
  async function account(name) {
    const ctx = await browser.newContext();
    const post = async (route, data) => {
      const res = await ctx.request.post(api + route, { data });
      if (!res.ok())
        throw Error(route + ' ' + res.status() + ' ' + (await res.text()).slice(0, 250));
      return (await res.json()).data;
    };
    await post('/auth/register', {
      name,
      email: name.toLowerCase() + token + '@example.org',
      password: 'Smoke!2a' + randomUUID(),
    });
    page = await ctx.newPage();
    page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => console.log('Page error', e.message.slice(0, 200)));
    page.on('response', async (res) => {
      if (res.status() >= 400 && res.url().startsWith(api))
        console.log('API', res.status(), new URL(res.url()).pathname);
    });
    return post;
  }
  const post = await account('Host');
  await post('/organizations', { name: 'Build Club ' + token, slug: 'club-' + token });
  await page.goto(web + '/hackathons/new');
  await page.getByPlaceholder(/AlmostHack Global/).fill(title);
  const next = () => page.getByRole('button', { name: /Continue to/ }).click();
  await next();
  const d = page.locator('input[type=datetime-local]');
  for (const [i, offset] of [-1, 1, 2, 3].entries()) {
    const date = new Date(Date.now() + offset * 86400000);
    await d
      .nth(i)
      .fill(new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  }
  for (let i = 0; i < 5; i++) await next();
  await page.getByRole('button', { name: /Publish Hackathon/ }).click();
  await page.waitForURL(/hackathons\/[a-f0-9-]{36}$/, { timeout: 15000 });
  const id = page.url().split('/').pop();
  await page.getByRole('heading', { name: title }).first().waitFor();
  for (const [resource, count] of [
    ['tracks', 1],
    ['judging-criteria', 4],
  ]) {
    const response = await page.context().request.get(api + '/hackathons/' + id + '/' + resource);
    assert.equal((await response.json()).data.length, count);
  }
  console.log('Published through wizard with tracks and rubric');
  await account('Builder');
  await page.goto(web + '/workspace');
  await page.getByText(title, { exact: false }).first().waitFor();
  await page.getByRole('button', { name: 'Register', exact: true }).first().click();
  await page.getByPlaceholder('Team name').fill('Build Crew');
  await page.getByRole('button', { name: 'Create team', exact: true }).click();
  await page.getByRole('heading', { name: 'Build Crew' }).first().waitFor();
  await page.goto(web + '/repositories');
  await page.getByRole('button', { name: 'Connect GitHub account' }).waitFor();
  console.log('Registration, team creation and repository access passed');
  const captain = page;
  const join = await account('Teammate');
  await join('/hackathons/' + id + '/registration', {});
  await captain.goto(web + '/workspace');
  await captain.getByPlaceholder(/Enter teammate/).fill('teammate' + token + '@example.org');
  await captain.getByRole('button', { name: 'Send Invite' }).click();
  await captain.getByText(/Invitation sent to/).waitFor();
  await page.goto(web + '/workspace');
  await page.getByRole('button', { name: 'Accept & Join' }).click();
  await page.getByRole('heading', { name: 'Build Crew' }).first().waitFor();
  console.log('Cross-account invitation and acceptance passed');

  // Move just this fixture into the submission window once registration is complete.
  const { PrismaClient } = require('../apps/api/node_modules/@prisma/client');
  const db = new PrismaClient();
  try {
    await db.hackathon.update({
      where: { id },
      data: {
        registrationEndsAt: new Date(Date.now() - 120000),
        startsAt: new Date(Date.now() - 60000),
      },
    });
  } finally {
    await db.$disconnect();
  }
  await page.locator('#sub-title').fill('Open Build Toolkit');
  await page.locator('#sub-track').selectOption({ index: 1 });
  await page
    .locator('#sub-desc')
    .fill('A searchable directory of community workshops and build teams.');
  await page.locator('#sub-demo').fill('https://example.org/demo');
  const saved = page.waitForResponse(
    (r) => r.url().endsWith('/submissions') && r.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Save Draft' }).click();
  assert.ok((await saved).ok());
  await captain.reload();
  await captain.locator('#sub-title').waitFor();
  await captain.waitForFunction(
    () => document.querySelector('#sub-title')?.value === 'Open Build Toolkit'
  );
  console.log('Shared draft persisted across team accounts');
}
run()
  .catch(async (e) => {
    console.error(e.message);
    if (page)
      console.error(
        (
          await page
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(-1000)
      );
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    for (const child of services) child.kill();
  });
