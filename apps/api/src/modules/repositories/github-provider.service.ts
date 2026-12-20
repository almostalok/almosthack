import { createHash } from 'node:crypto';
import {
  Injectable,
  Optional,
  Logger,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
  BadGatewayException,
} from '@nestjs/common';

import { QueueService } from '../../infrastructure/queue/queue.service';

export interface GitHubUserResponse {
  id: number;
  login: string;
  avatar_url: string;
  email?: string | null;
  name?: string | null;
}

export interface GitHubRepoResponse {
  localHead?: string;
  checkedAt?: string;
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  default_branch: string;
  private: boolean;
  owner: {
    login: string;
    id: number;
  };
  permissions?: {
    admin?: boolean;
    push?: boolean;
    pull?: boolean;
  };
}

@Injectable()
export class GitHubProviderService {
  private readonly logger = new Logger(GitHubProviderService.name);

  constructor(@Optional() private readonly queues?: QueueService) {}

  private localCli(token: string) {
    if (!token.startsWith('almosthack-local-gh:')) return false;
    if (
      process.env.NODE_ENV !== 'development' ||
      process.env.ALMOSTHACK_LOCAL_DEMO !== '1' ||
      !process.env.ALMOSTHACK_GH_ID ||
      token !== 'almosthack-local-gh:' + process.env.ALMOSTHACK_GH_ID
    )
      throw new ForbiddenException('Start the local profile with the linked GitHub CLI account.');
    return true;
  }

  private async publicRepo(owner: string, name: string): Promise<GitHubRepoResponse> {
    if (
      owner.toLowerCase() !== process.env.ALMOSTHACK_GH_OWNER?.toLowerCase() ||
      !/^[a-z0-9_.-]{1,100}$/i.test(name) ||
      name === '.' ||
      name === '..'
    )
      throw new ForbiddenException('Use a public repository owned by the linked GitHub account.');
    if (!this.queues) throw new BadGatewayException('GitHub queue unavailable.');
    const queue = this.queues.getQueue('github-public');
    const job = await this.queues.addJob('github-public', 'head', { name }, { attempts: 1 });
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      const result = await queue.getJob(job.id!);
      if (result?.failedReason)
        throw new BadGatewayException('Check the public repository name and GitHub CLI sign-in.');
      const repo = result?.returnvalue as GitHubRepoResponse | undefined;
      if (
        repo?.localHead &&
        /^[a-f0-9]{40}$/.test(repo.localHead) &&
        repo.private === false &&
        repo.full_name.toLowerCase() === (owner + '/' + name).toLowerCase() &&
        String(repo.owner.id) === process.env.ALMOSTHACK_GH_ID
      )
        return repo;
    }
    throw new BadGatewayException('GitHub lookup timed out. Check the local worker and retry.');
  }

  private get clientId(): string {
    return process.env.GITHUB_CLIENT_ID || 'mock_github_client_id';
  }

  private get clientSecret(): string {
    return process.env.GITHUB_CLIENT_SECRET || 'mock_github_client_secret';
  }

  public getOAuthAuthorizationUrl(state: string, redirectUri?: string): string {
    const baseUrl = 'https://github.com/login/oauth/authorize';
    const params = new URLSearchParams({
      client_id: this.clientId,
      state,
      scope: 'user:email public_repo',
    });

    if (redirectUri) {
      params.append('redirect_uri', redirectUri);
    }

    return `${baseUrl}?${params.toString()}`;
  }

  public async exchangeCodeForToken(
    code: string,
    redirectUri?: string
  ): Promise<{ accessToken: string; tokenType: string; scope: string }> {
    const url = 'https://github.com/login/oauth/access_token';
    const payload: Record<string, string> = {
      client_id: this.clientId,
      client_secret: this.clientSecret,
      code,
    };

    if (redirectUri) {
      payload.redirect_uri = redirectUri;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'AlmostHack-App',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new BadGatewayException({
          code: 'GITHUB_OAUTH_FAILED',
          message: 'Failed to exchange authorization code with GitHub.',
        });
      }

      const data = (await response.json()) as any;

      if (data.error || !data.access_token) {
        this.logger.warn(
          `GitHub OAuth token exchange error: ${data.error_description || data.error || 'Unknown error'}`
        );
        throw new UnauthorizedException({
          code: 'INVALID_OAUTH_CODE',
          message: data.error_description || 'Invalid or expired authorization code.',
        });
      }

      return {
        accessToken: data.access_token,
        tokenType: data.token_type || 'bearer',
        scope: data.scope || '',
      };
    } catch (err: any) {
      if (err instanceof UnauthorizedException || err instanceof BadGatewayException) {
        throw err;
      }
      this.logger.error(`GitHub OAuth code exchange network error: ${err.message}`);
      throw new BadGatewayException({
        code: 'GITHUB_UNAVAILABLE',
        message: 'Unable to communicate with GitHub OAuth service.',
      });
    }
  }

  public async getAuthenticatedUser(accessToken: string): Promise<GitHubUserResponse> {
    return this.githubFetch<GitHubUserResponse>('/user', accessToken);
  }

  public async createRepository(
    accessToken: string,
    options: { name: string; description?: string; isPrivate?: boolean }
  ): Promise<GitHubRepoResponse> {
    return this.githubFetch<GitHubRepoResponse>('/user/repos', accessToken, {
      method: 'POST',
      body: JSON.stringify({
        name: options.name,
        description: options.description || 'Repository provisioned by AlmostHack',
        private: options.isPrivate ?? false,
        auto_init: true,
      }),
    });
  }

  async getBranchHead(token: string, repositoryId: string, branch: string) {
    if (this.localFixture(token)) return this.localSha(repositoryId);
    const commit = await this.githubFetch<{ sha: string }>(
      `/repositories/${encodeURIComponent(repositoryId)}/commits/${encodeURIComponent(branch)}`,
      token
    );
    return commit.sha;
  }

  public async getRepository(
    accessToken: string,
    owner: string,
    repo: string
  ): Promise<GitHubRepoResponse> {
    if (this.localCli(accessToken)) return this.publicRepo(owner, repo);
    if (this.localFixture(accessToken)) {
      if (owner !== 'demo' || !/^[a-z0-9-]{2,70}$/.test(repo))
        throw new NotFoundException(
          'Use demo/ followed by a project slug, for example demo/civic-lens.'
        );
      const id = createHash('sha256').update(repo).digest().readUInt32BE();
      return {
        id,
        name: repo,
        full_name: owner + '/' + repo,
        html_url: 'http://localhost:3000/local-demo?repo=' + repo,
        default_branch: 'main',
        private: false,
        owner: { id: 1, login: owner },
        permissions: { push: true },
      };
    }
    return this.githubFetch<GitHubRepoResponse>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      accessToken
    );
  }

  public async verifyRepositoryAccess(
    accessToken: string,
    owner: string,
    repo: string
  ): Promise<GitHubRepoResponse> {
    const repository = await this.getRepository(accessToken, owner, repo);

    // Verify user has push or admin permissions on the repository
    if (repository.permissions && !repository.permissions.push && !repository.permissions.admin) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_REPO_PERMISSIONS',
        message: `You do not have write/push access to repository '${owner}/${repo}'.`,
      });
    }

    return repository;
  }

  public async revokeToken(accessToken: string): Promise<void> {
    if (this.localFixture(accessToken) || this.localCli(accessToken)) return;
    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      return;
    }

    const url = `https://api.github.com/applications/${this.clientId}/grant`;
    try {
      const authHeader = `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`;
      await fetch(url, {
        method: 'DELETE',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
          'User-Agent': 'AlmostHack-App',
        },
        body: JSON.stringify({ access_token: accessToken }),
      });
    } catch (err: any) {
      this.logger.warn(`Failed to revoke GitHub token remotely: ${err.message}`);
    }
  }

  private localSha(id: string) {
    return createHash('sha256')
      .update('local-source-' + id)
      .digest('hex')
      .slice(0, 40);
  }
  private localFixture(token: string) {
    if (token !== 'almosthack-fixture-only') return false;
    if (process.env.ALMOSTHACK_LOCAL_DEMO !== '1' || process.env.NODE_ENV !== 'development')
      throw new ForbiddenException('Demo repositories require the isolated local profile.');
    return true;
  }
  async readSnapshot(token: string, repositoryId: string, commit: string) {
    if (this.localFixture(token)) {
      if (commit !== this.localSha(repositoryId))
        throw new NotFoundException('Unknown demo commit.');
      return [
        {
          path: 'src/project.ts',
          content: `export const project="${repositoryId}";\nexport function countOpen(items: {closed:boolean}[]) { return items.filter(row=>!row.closed).length; }`,
        },
      ];
    }
    if (!/^\d+$/.test(repositoryId) || !/^[a-f0-9]{40}$/i.test(commit))
      throw new UnprocessableEntityException('Invalid GitHub snapshot');
    const base = '/repositories/' + repositoryId + '/git/';
    type Entry = { path: string; type: string; mode: string; size?: number; sha: string };
    const tree = await this.githubFetch<{ tree: Entry[]; truncated: boolean }>(
      base + 'trees/' + commit + '?recursive=1',
      token
    );
    const candidates = tree.tree.filter(
      (f) =>
        f.type === 'blob' &&
        f.mode.startsWith('100') &&
        /\.(tsx?|jsx?|mjs|cjs|py|go|java|rs|cpp|c|h|cs|swift|kt|rb|php|vue|svelte)$/i.test(
          f.path
        ) &&
        !/(^|\/)(node_modules|\.next|vendor|dist|build|coverage|target)\/|\.min\.js$/i.test(f.path)
    );
    if (
      tree.truncated ||
      candidates.length > 120 ||
      candidates.some((f) => (!f.size && f.size !== 0) || f.size! > 262144) ||
      candidates.reduce((n, f) => n + (f.size || 0), 0) > 2097152
    )
      throw new UnprocessableEntityException(
        'Snapshot exceeds review limits. Manual review required.'
      );
    const files: { path: string; content: string }[] = [];
    for (let i = 0; i < candidates.length; i += 4) {
      const batch = await Promise.all(
        candidates.slice(i, i + 4).map(async (f) => {
          if (!/^[a-f0-9]{40}$/i.test(f.sha))
            throw new UnprocessableEntityException('Invalid blob reference');
          const blob = await this.githubFetch<{ encoding: string; content: string; sha: string }>(
            base + 'blobs/' + f.sha,
            token
          );
          if (blob.encoding !== 'base64' || blob.sha !== f.sha)
            throw new UnprocessableEntityException('GitHub source unavailable');
          const bytes = Buffer.from(blob.content, 'base64');
          if (bytes.length !== f.size || bytes.includes(0))
            throw new UnprocessableEntityException('Invalid source file');
          return { path: f.path, content: bytes.toString('utf8') };
        })
      );
      files.push(...batch);
    }
    if (!files.some((f) => f.content.trim()))
      throw new UnprocessableEntityException(
        'No supported source files found. Manual review required.'
      );
    return files;
  }

  private async githubFetch<T>(path: string, accessToken: string, init?: RequestInit): Promise<T> {
    if (this.localFixture(accessToken)) throw new ForbiddenException('Use a demo repository.');
    const cli = this.localCli(accessToken);
    if (
      cli &&
      (init ||
        !/^\/repositories\/\d+\/git\/(trees|blobs)\/[a-f0-9]{40}(?:\?recursive=1)?$/.test(path))
    )
      throw new ForbiddenException('The local GitHub connection only reads public repositories.');
    const url = `https://api.github.com${path.startsWith('/') ? path : `/${path}`}`;

    try {
      const response = await fetch(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
        ...init,
        headers: {
          Accept: 'application/vnd.github.v3+json',
          ...(cli ? {} : { Authorization: `Bearer ${accessToken}` }),
          'User-Agent': 'AlmostHack-App',
          'Content-Type': 'application/json',
          ...init?.headers,
        },
      });

      if (!response.ok) {
        await this.handleGitHubErrorResponse(response);
      }

      return (await response.json()) as T;
    } catch (err: any) {
      if (
        err instanceof UnauthorizedException ||
        err instanceof ForbiddenException ||
        err instanceof NotFoundException ||
        err instanceof ConflictException ||
        err instanceof UnprocessableEntityException ||
        err instanceof BadGatewayException
      ) {
        throw err;
      }

      this.logger.error(`GitHub API HTTP request failed: ${err.message}`);
      throw new BadGatewayException({
        code: 'GITHUB_API_ERROR',
        message: 'Failed to communicate with GitHub API.',
      });
    }
  }

  private async handleGitHubErrorResponse(response: Response): Promise<never> {
    let errorData: any = null;
    try {
      errorData = await response.json();
    } catch {
      // Body not JSON
    }

    const status = response.status;
    const message = errorData?.message || `GitHub returned status ${status}`;

    if (status === 401) {
      throw new UnauthorizedException({
        code: 'GITHUB_TOKEN_EXPIRED',
        message:
          'Your GitHub access token is invalid or has expired. Please reconnect your GitHub account.',
      });
    }

    if (status === 403) {
      throw new ForbiddenException({
        code: 'GITHUB_FORBIDDEN',
        message: `GitHub access denied: ${message}`,
      });
    }

    if (status === 404) {
      throw new NotFoundException({
        code: 'GITHUB_RESOURCE_NOT_FOUND',
        message: 'Target GitHub user or repository was not found.',
      });
    }

    if (status === 409 || status === 422) {
      throw new ConflictException({
        code: 'GITHUB_REPOSITORY_EXISTS',
        message: `GitHub repository error: ${message}`,
      });
    }

    throw new BadGatewayException({
      code: 'GITHUB_PROVIDER_ERROR',
      message: `GitHub provider error (${status}): ${message}`,
    });
  }
}
