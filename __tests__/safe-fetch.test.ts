import { describe, it, expect, vi, afterEach } from 'vitest';
import { isPrivateAddress, safeFetch } from '@/lib/server/safe-fetch';

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254',
    '0.0.0.0', '100.64.0.1', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', 'not-an-ip',
  ])('blocks %s', (ip) => expect(isPrivateAddress(ip)).toBe(true));

  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111', '::ffff:8.8.8.8'])(
    'allows %s', (ip) => expect(isPrivateAddress(ip)).toBe(false));
});

describe('safeFetch', () => {
  it.each([
    'http://127.0.0.1/', 'http://localhost:3000/', 'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/', 'file:///etc/passwd', 'ftp://example.com/',
  ])('rejects %s', async (url) => {
    await expect(safeFetch(url)).rejects.toThrow(/Blocked/);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('re-checks every redirect hop and blocks a redirect to a private IP', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/latest/meta-data/' } }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(safeFetch('http://8.8.8.8/')).rejects.toThrow(/Blocked/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('follows a public redirect', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 301, headers: { location: 'https://1.1.1.1/x' } }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await safeFetch('http://8.8.8.8/');
    expect(res.status).toBe(200);
    expect(String(fetchMock.mock.calls[1][0])).toBe('https://1.1.1.1/x');
  });
});
