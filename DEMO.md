# Stride interactive demo

Open Stride-Demo.html directly in a modern browser, or run the Next.js web workspace and open /demo. The landing page is at /. Sign-in and registration in the Next app use the existing live auth service. The demo is separate and does not require credentials.

## Present in five minutes

1. Choose Explore dashboard. Open a flagged project from the review queue. Check the event timeline. Open Analytics to change the registration period, then try Demo tour.
2. Join Buildspace as a participant. Register, create a team, connect the example repository and submit a project.
3. Use the role menu to switch to Organizer. Open the new submission from the review queue or Submissions and clear its review. Switch to Judge to score it.
4. For a quick finale, choose Score a project in Demo tour. Code for Good has one remaining evaluation. Review Orbit AI, enter three scores from 0 to 10 and feedback. Choose Publish results in the tour to approve and release the standings.
5. Choose See the outcome to open Hack the City. Select a project for its weighted score and comments. Certificates supports printing or saving as PDF through your browser.
6. Show Admin account controls. Use Settings → Reset demo to start over.

For a single continuous story, create a new hackathon, open registration, follow the participant and organizer steps above, close submissions under Configuration, score as Judge, approve and publish as Organizer, then open Certificates as Participant.

## Boundaries

The standalone file stores state in one browser. Refresh the tab after replacing the file. Reset demo clears your changes, so use it only when you want the original scenario back.

The role switcher lets a presenter play each account. In Judging, assign multiple reviewers and switch to each judge to score independently. The demo averages completed reviews and weights innovation, execution and impact at 40%, 35% and 25%. You can also accept a team invitation as the invitee, schedule or cancel announcements, export CSV files and verify a certificate before and after revocation.

The demo uses a manual event lifecycle. Scheduled items are processed while the file is open or when it next opens. Repository connections, identity and notifications are simulated. Source comparisons use the supplied samples. Certificate lookup checks only this browser’s demo records.

## Development

Use Node 20+ and pnpm 9.4.0 at the repository root. Run pnpm --filter @almosthack/web... install --frozen-lockfile followed by pnpm --filter @almosthack/web dev. For the standalone export, make esbuild and playwright available to Node using an optional tools directory on NODE_PATH. Run node scripts/build-demo.cjs from the root to write ../Stride-Demo.html. Install Playwright Chromium or set CHROMIUM_PATH to your browser executable, then run node scripts/test-demo.cjs. The test uses a fresh browser context.

## Running the authenticated app

Use separate local PostgreSQL and Redis instances. Configure the API environment from apps/api/.env.example. Set DATABASE_URL, REDIS_URL, SESSION_SECRET, ENCRYPTION_KEY, CORS_ORIGIN and APP_URL. For production, use a dedicated random ENCRYPTION_KEY with at least 32 characters and keep it stable. Accounts linked with a different key will need to reconnect unless their stored credentials are migrated. Set NEXT_PUBLIC_API_URL in the web build environment to the API origin. The default web and API ports are 3000 and 4000.

For GitHub, provide GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET only to the API. Configure the OAuth callback at the API origin under /api/v1/github/callback. The current integration requests access to public repositories. The captain connects a GitHub account, then links owner/repository. Final submission reads the default branch commit and keeps the draft editable if capture fails.

Run these commands from the repository root against a new development database. For an existing installation, review the migrations and back up the database first. The organization migration maps legacy organizer and admin memberships to organization admins.

```sh
pnpm install --frozen-lockfile
pnpm --filter @almosthack/api exec prisma generate
pnpm --filter @almosthack/api exec prisma migrate deploy
pnpm --filter @almosthack/api build
pnpm --filter @almosthack/web build
```

Start the API and web app in separate terminals with `pnpm --filter @almosthack/api start:prod` and `pnpm --filter @almosthack/web start`. Use HTTPS with secure session cookies in production. Create an organization, then open /hackathons/new. Participants register at /workspace. Judges use /judging. Invite-only registration requests wait for an organizer decision. Individual projects use one-person rosters. Certificates have public lookup URLs under /verify.

## Checks and deployment limits

Use a disposable migrated PostgreSQL database for all tests. Set ALMOSTHACK_TEST_DATABASE to isolated only for that database. A Prisma connection limit of 8 was used for the local concurrency checks. Run the API Jest suite in band and the test:e2e script. With both builds complete and ports 4000 and 3305 free, run `node scripts/test-live.cjs` using the same Playwright setup as the offline test. This creates accounts and an event. The script launches the compiled API in test mode and the web build locally.

The browser check covers publication, registration, invitations, shared drafts and the GitHub connection screen with three separate accounts. It moves the fixture event into its submission window after registration. It does not authorize GitHub. API tests simulate GitHub calls and queue infrastructure. Before launch, verify real OAuth, Redis and worker delivery, hosting and TLS. The API processes scheduled in-app announcements every 30 seconds while running. A similarity flag needs human review. Certificate checks use the saved issuance and revocation records. The demo and authenticated app have separate data stores.

## Local role testing on Windows

The seeded app uses [the local account picker](http://localhost:3000/local-demo). It connects to the running Next.js app and Nest API at ports 3000 and 4000. This is separate from the browser-only /demo. Sign-ins use ordinary session cookies. Use Switch account between steps. For two accounts side by side use a separate browser profile or private window.

1. Accept the Studio North invitation as Teammate.
2. Submit the prefilled Civic Lens draft as Participant.
3. As Organizer, open Judging for Buildspace Sprint and assign Rohan Kapoor and Priya Sen to Civic Lens.
4. Submit all remaining evaluations as Judge and Second judge, including Orbit AI.
5. As Organizer, calculate results, approve, publish and issue certificates.
6. View the standings and feedback as Participant. Check organization members as Admin.

Launch Week accepts new registrations. Hack the City has published results. Open Source Weekend is a draft.

The launcher uses a dedicated database under the current Windows account's temporary folder, a local-only API and sample repositories. Re-running it preserves the records while this folder exists. The local accounts share a fixture password and should never be used in a deployed installation. The six sample login names are participant, teammate, organizer, judge, reviewer and admin at almosthack.test. The picker fills credentials automatically. Switching too quickly can trigger the normal ten-login limit for one minute. GitHub requests for fixture accounts use local data. The API handles scheduled in-app announcements itself.

### Live GitHub and worker testing

Choose **GitHub captain** to open GitHub Lab. Use **Refresh commit** to look up the default branch of [almostalok/orbit](https://github.com/almostalok/orbit). Choose **Open workspace** and submit the Orbit draft to capture the current SHA. As Organizer, open **Hackathons → GitHub Lab → Judging**, then assign the two judges. Return to GitHub Lab for results and certificates. The Organizer shortcut on the account picker opens Buildspace Sprint.

This profile uses the signed-in Windows GitHub CLI account almostalok. The worker reads public repository metadata and commit IDs for that owner. Only the repository name goes into the lookup job. The local captain can link another public repository owned by that account. Source review uses public GitHub API requests subject to anonymous rate limits. This profile does not authorize private repositories, push changes, provision repositories or set up browser OAuth for other users.

The launcher starts password-protected Redis on loopback port 56379 and a BullMQ process for the github-public and infrastructure-test queues. [API readiness](http://localhost:4000/health/ready) reports the database and Redis status. Use Refresh commit and check worker.log in %TEMP%/AlmostHack-Local-v1 for job completion. The Redis runtime lives in the redis-8.12.2 subdirectory there. Keep the whole local runtime out of version control.

From a normal PowerShell session in this checkout run `./scripts/local-demo.ps1 start` to start, `./scripts/local-demo.ps1 restart` to reload the built apps or `./scripts/local-demo.ps1 stop` to stop. The launcher uses the installed sibling AlmostHack-Preview/qa PostgreSQL runtime and the compiled web, API and worker builds. After source changes rebuild the affected packages before restarting. The seeded instance is intended for local testing only.

