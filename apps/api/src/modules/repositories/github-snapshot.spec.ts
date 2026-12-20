import { GitHubProviderService } from './github-provider.service';
describe('GitHub source snapshots', () => {
  const sha = 'a'.repeat(40);
  const source = 'const value = 1';
  const api = new GitHubProviderService();
  afterEach(() => jest.restoreAllMocks());
  it('reads the requested commit, excludes dependencies, and decodes blobs', async () => {
    const blob = { type: 'blob', size: source.length, mode: '100644', sha };
    const request = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        Response.json({
          tree: [
            { ...blob, path: 'src/index.ts' },
            { ...blob, path: 'node_modules/test.ts' },
          ],
        })
      )
      .mockResolvedValueOnce(
        Response.json({ sha, encoding: 'base64', content: Buffer.from(source).toString('base64') })
      );
    expect(await api.readSnapshot('fixture', '12', sha)).toEqual([
      { path: 'src/index.ts', content: source },
    ]);
    expect(request.mock.calls[0][0]).toContain('/repositories/12/git/trees/' + sha);
    expect(request).toHaveBeenCalledTimes(2);
  });
  it('does not grade partial snapshots', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(Response.json({ truncated: true, tree: [] }));
    await expect(api.readSnapshot('fixture', '12', sha)).rejects.toThrow('Manual review');
  });
});
describe('Local GitHub CLI boundaries', () => {
  const marker = 'almosthack-local-gh:123';
  const api = new GitHubProviderService();
  beforeEach(() => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      NODE_ENV: 'development',
      ALMOSTHACK_LOCAL_DEMO: '1',
      ALMOSTHACK_GH_OWNER: 'team',
      ALMOSTHACK_GH_ID: '123',
    });
  });
  afterEach(() => jest.restoreAllMocks());

  it('refuses other owners, writes and use outside the local profile', async () => {
    const request = jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Unexpected HTTP'));
    await expect(api.getRepository(marker, 'foreign', 'project')).rejects.toThrow('owned by');
    await expect(api.createRepository(marker, { name: 'test' })).rejects.toThrow('only reads');
    process.env.ALMOSTHACK_LOCAL_DEMO = '0';
    await expect(api.getRepository(marker, 'team', 'project')).rejects.toThrow('local profile');
    expect(request).not.toHaveBeenCalled();
  });

  it('never forwards the local marker as GitHub credentials', async () => {
    const request = jest.spyOn(global, 'fetch').mockResolvedValue(Response.json({ tree: [] }));
    await expect(api.readSnapshot(marker, '12', 'a'.repeat(40))).rejects.toThrow(
      'No supported source'
    );
    expect(request.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization');
  });
});
