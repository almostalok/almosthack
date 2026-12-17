# AlmostHack — Setup Guide

Covers two ways to get the repo running (global tools vs. project-local) and how to configure environment variables. Deeper references live in [docs/](docs/): [development.md](docs/development.md), [deployment.md](docs/deployment.md), [architecture.md](docs/architecture.md), [runbooks/](docs/runbooks/).

## 1. Prerequisites

| Tool | Version |
| :--- | :--- |
| Node.js | >= 20 (tested on 22) |
| pnpm | >= 9 (repo pins 9.4.0) |
| Docker + Compose | for PostgreSQL 16 and Redis 7 |

## 2. Installing tooling

### Option A — Global tools, no root (Arch Linux, recommended)

On Arch, `npm i -g` without a prefix needs root, and `pacman -S pnpm` needs sudo. A user-level global prefix avoids both:

```bash
# one-time: put ~/.local/bin on PATH (add to ~/.bashrc or ~/.zshrc)
export PATH="$HOME/.local/bin:$PATH"

npm i -g --prefix ~/.local pnpm@9.4.0 turbo tsx
pnpm -v   # 9.4.0
```

With sudo available, the system package works too: `sudo pacman -S pnpm`.

### Ubuntu / Debian

```bash
# Node 22 via NodeSource (or use nvm)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# Docker
sudo apt-get install -y docker.io docker-compose-v2
sudo usermod -aG docker "$USER"   # log out and back in afterwards

# pnpm + tools (system-wide, or use the ~/.local prefix from Option A)
sudo npm i -g pnpm@9.4.0 turbo tsx
```

Recent Ubuntu/Debian releases mark the system Python and some tooling as "externally managed". That only affects `pip`. Node tooling installed through `npm` isn't affected.

### Windows

Easiest: use **WSL2** with Ubuntu and follow the Ubuntu steps above. Keep the repo inside the WSL filesystem (`~/...`), not `/mnt/c`, for speed and file watching. Docker Desktop with the WSL2 backend works for the containers.

Native Windows (PowerShell):

```powershell
winget install OpenJS.NodeJS.LTS
winget install Docker.DockerDesktop
npm i -g pnpm@9.4.0 turbo tsx
pnpm -v
```

Notes for native Windows:
- Copy env files with `Copy-Item .env.example .env` (and likewise for `apps/api` and `apps/web`).
- Replace the shell commands that use `export`, `set -a` and `$(...)` with PowerShell: `$env:DATABASE_URL = "..."`, or put the values in `apps/api/.env`.
- For the `tsx` preload workaround, set it as `$env:NODE_OPTIONS = "--import tsx"` after `npm i -g tsx`, or run the API from WSL.
- If scripts are blocked, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### Option B — Project-local

```bash
corepack enable          # uses the "packageManager" field (pnpm@9.4.0)
pnpm install
```

`turbo` is a devDependency, so the scripts below find it locally.

## 3. Install and start infrastructure

```bash
pnpm install --frozen-lockfile
docker compose up -d      # PostgreSQL + Redis
```

Check the ports in [docker-compose.yml](docker-compose.yml). If Postgres is mapped to a different host port than `5432`, set it in `DATABASE_URL`.

## 4. Environment variables

There are three env files. Copy each from its template:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Never commit real `.env` files. In staging and production, inject variables through your secret manager.

### Root `.env` (shared / docker-compose)

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | Postgres connection string |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Postgres container credentials |
| `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT` | Redis connection |
| `NODE_ENV`, `PORT`, `API_PORT`, `WEB_PORT`, `API_PREFIX` | Server config (API on 4000, web on 3000) |
| `CORS_ORIGIN` | Allowed web origin |
| `JWT_SECRET`, `SESSION_SECRET` | Auth secrets. Use long random values |
| `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` | URLs exposed to the browser |
| `LOG_LEVEL` | Log verbosity |

### `apps/api/.env`

`DATABASE_URL`, `REDIS_URL`, `NODE_ENV`, `PORT`, `API_PREFIX`, `CORS_ORIGIN`, `JWT_SECRET`, `SESSION_SECRET`, `LOG_LEVEL`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `GIT_COMMIT_SHA`, `APP_VERSION`, `BUILD_TIMESTAMP`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_WEBHOOK_SECRET`.

`DATABASE_URL` is required. The API refuses to boot without it.

### `apps/web/.env`

`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, `PORT`, `NODE_ENV`.

### Global (shell-level) env

If you prefer one source of truth instead of per-app files, export the root `.env` into your shell before starting a service:

```bash
set -a; . ./.env; set +a
```

Shell variables override nothing in Docker; they only apply to processes started from that shell.

## 5. Database

```bash
cd apps/api
pnpm prisma:generate
pnpm prisma:migrate
cd ../..
```

Check status with `pnpm --filter @almosthack/api exec prisma migrate status`.

## 6. Run

```bash
pnpm dev     # web + api + worker via turbo
```

| Service | URL |
| :--- | :--- |
| Web | http://localhost:3000 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/docs |
| Liveness / readiness | `/health/live`, `/health/ready` |

## 7. Troubleshooting

**API crashes with `ERR_MODULE_NOT_FOUND ... packages/types/src/rbac`.**
`@almosthack/types` points at TypeScript source (`src/index.ts`) with extensionless imports. Newer Node can't resolve those natively. Preload `tsx`:

```bash
T=$(npm root -g --prefix ~/.local)/tsx/dist
cd apps/api
NODE_OPTIONS="--require $T/preflight.cjs --import file://$T/loader.mjs" pnpm dev
```

Remember to export the root `.env` first (section 4). A permanent fix is to build `packages/types` to `dist` or add `.js` extensions to its imports.

**`DATABASE_URL environment variable is required`.** The API reads its own environment, not the root `.env`. Create `apps/api/.env` or export the root file as shown above.

**`sudo: a password is required`.** Use Option A above.

**Port in use.** Change `PORT` / `API_PORT` / `WEB_PORT`, or stop the conflicting process.

## 8. Useful commands

| Command | Action |
| :--- | :--- |
| `pnpm dev` | Run web, api, worker |
| `pnpm build` | Production build |
| `pnpm lint` / `pnpm type-check` / `pnpm test` | Quality checks |
| `pnpm audit:security` | Secret hygiene and migration audit |
| `pnpm smoke-test` | Post-deploy smoke tests (`API_URL=...`) |
| `docker compose up --build -d` | Full containerized stack |
