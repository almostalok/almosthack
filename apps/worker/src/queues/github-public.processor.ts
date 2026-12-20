import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Worker } from 'bullmq';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { RedisService } from '../infrastructure/redis/redis.service';

const run = promisify(execFile);
type Lookup = { name: string };

// Only the local worker may call the signed-in CLI. Never put its credentials
// or unfiltered responses in the queue, the app database or logs.
@Injectable()
export class GitHubPublicProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GitHubPublicProcessor.name);
  private worker?: Worker<Lookup>;
  constructor(private readonly redis: RedisService) {}

  onModuleInit() {
    if (
      process.env.NODE_ENV !== 'development' ||
      process.env.ALMOSTHACK_LOCAL_DEMO !== '1' ||
      !process.env.ALMOSTHACK_GH_OWNER
    )
      return;
    this.worker = new Worker<Lookup>('github-public', (job) => this.lookup(job.data), {
      connection: this.redis.getClient(),
      concurrency: 2,
      limiter: { max: 20, duration: 60000 },
    });
    this.worker.on('completed', (job) =>
      this.logger.log('GitHub public HEAD resolved for job ' + job.id)
    );
    this.worker.on('failed', (job) => this.logger.warn('Public lookup failed for job ' + job?.id));
    this.worker.on('error', () => this.logger.error('GitHub queue connection error'));
  }

  private async read(path: string, filter: string) {
    try {
      const { stdout } = await run(
        'gh.exe',
        ['api', '--hostname', 'github.com', '--method', 'GET', path, '--jq', filter],
        {
          windowsHide: true,
          timeout: 7000,
          maxBuffer: 65536,
          env: { ...process.env, GH_PROMPT_DISABLED: '1' },
        }
      );
      return JSON.parse(stdout);
    } catch {
      throw new Error('Unable to read GitHub. Check the public repository and local CLI sign-in.');
    }
  }

  async lookup({ name }: Lookup) {
    const owner = process.env.ALMOSTHACK_GH_OWNER;
    const accountId = Number(process.env.ALMOSTHACK_GH_ID);
    if (
      !owner ||
      !/^[a-z0-9-]{1,39}$/i.test(owner) ||
      !Number.isSafeInteger(accountId) ||
      typeof name !== 'string' ||
      !/^[a-z0-9_.-]{1,100}$/i.test(name) ||
      name === '.' ||
      name === '..'
    )
      throw new Error('Invalid repository.');
    const base = 'repos/' + owner + '/' + name;
    const repo = await this.read(
      base,
      '{id,name,full_name,private,visibility,default_branch,owner:{login:.owner.login,id:.owner.id},push:.permissions.push}'
    );
    if (
      repo.private !== false ||
      repo.visibility !== 'public' ||
      repo.owner.id !== accountId ||
      repo.full_name.toLowerCase() !== (owner + '/' + name).toLowerCase() ||
      repo.push !== true
    )
      throw new Error('Choose a public repository owned by the linked GitHub account.');
    const head = await this.read(
      base + '/commits/' + encodeURIComponent(repo.default_branch),
      '{sha}'
    );
    if (!/^[0-9a-f]{40}$/.test(head.sha)) throw new Error('No commit found on the default branch.');
    return {
      id: repo.id,
      name: repo.name,
      full_name: repo.full_name,
      html_url: 'https://github.com/' + repo.full_name,
      default_branch: repo.default_branch,
      owner: repo.owner,
      private: false,
      permissions: { push: true },
      localHead: head.sha,
      checkedAt: new Date().toISOString(),
    };
  }

  async onModuleDestroy() {
    await this.worker?.close();
  }
}
