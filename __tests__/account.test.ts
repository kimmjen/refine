import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { NextApiRequest, NextApiResponse } from 'next';

function mockReq(overrides: Partial<NextApiRequest> = {}): NextApiRequest {
    return { method: 'POST', headers: {}, query: {}, body: {}, ...overrides } as NextApiRequest;
}

function mockRes() {
    const res = {
        _status: 200,
        _json: null as unknown,
        status(code: number) { res._status = code; return res; },
        json(data: unknown) { res._json = data; return res; },
        end() { return res; },
        setHeader: vi.fn(),
    };
    return res as unknown as NextApiResponse & { _status: number; _json: unknown };
}

// shared_links / link_images / user_categories 호출을 기록하는 최소 Supabase mock
function mockSupabase(opts: { linkIds?: number[]; storagePaths?: (string | null)[]; deleteUserError?: unknown } = {}) {
    const calls: string[] = [];
    const removed: string[][] = [];
    const supabase = {
        from(table: string) {
            const chain = {
                select: () => chain,
                delete: () => { calls.push(`delete:${table}`); return chain; },
                in: () => Promise.resolve({ data: (opts.storagePaths || []).map((p) => ({ storage_path: p })), error: null }),
                eq: () => table === 'shared_links' && !calls.includes('delete:shared_links')
                    ? Promise.resolve({ data: (opts.linkIds || []).map((id) => ({ id })), error: null })
                    : Promise.resolve({ error: null }),
            };
            return chain;
        },
        storage: { from: () => ({ remove: (paths: string[]) => { removed.push(paths); return Promise.resolve({ error: null }); } }) },
        auth: {
            admin: {
                deleteUser: vi.fn(() => Promise.resolve({ error: opts.deleteUserError ?? null })),
                generateLink: vi.fn(() => Promise.resolve({ data: { user: { id: 'toss-user-id' } } })),
            },
        },
    };
    return { supabase, calls, removed };
}

describe('deleteUserAccount', () => {
    it('removes storage images, links, categories, then the auth user', async () => {
        const { deleteUserAccount } = await import('@/lib/server/delete-account');
        const { supabase, calls, removed } = mockSupabase({ linkIds: [1, 2], storagePaths: ['og/a.jpg', null, 'og/b.png'] });

        await deleteUserAccount(supabase as never, 'u1');

        expect(removed).toEqual([['og/a.jpg', 'og/b.png']]);
        expect(calls).toEqual(['delete:shared_links', 'delete:user_categories', 'delete:error_logs']);
        expect(supabase.auth.admin.deleteUser).toHaveBeenCalledWith('u1');
    });

    it('throws when the auth user cannot be deleted', async () => {
        const { deleteUserAccount } = await import('@/lib/server/delete-account');
        const { supabase } = mockSupabase({ deleteUserError: new Error('boom') });
        await expect(deleteUserAccount(supabase as never, 'u1')).rejects.toThrow('boom');
    });
});

describe('API: delete-account', () => {
    beforeEach(() => { vi.resetModules(); });

    it('rejects non-POST with 405', async () => {
        vi.doMock('@/lib/auth', () => ({ getAuthUser: vi.fn() }));
        const { default: handler } = await import('../pages/api/delete-account');
        const res = mockRes();
        await handler(mockReq({ method: 'GET' }), res);
        expect(res._status).toBe(405);
    });

    it('returns 401 when not authenticated', async () => {
        vi.doMock('@/lib/auth', () => ({ getAuthUser: vi.fn().mockResolvedValue(null) }));
        const { default: handler } = await import('../pages/api/delete-account');
        const res = mockRes();
        await handler(mockReq(), res);
        expect(res._status).toBe(401);
    });

    it('deletes only the authenticated user', async () => {
        const { supabase } = mockSupabase();
        vi.doMock('@/lib/auth', () => ({ getAuthUser: vi.fn().mockResolvedValue({ id: 'me' }) }));
        vi.doMock('@/lib/supabase', () => ({ createSupabaseServerClient: () => supabase }));
        const { default: handler } = await import('../pages/api/delete-account');
        const res = mockRes();
        await handler(mockReq({ body: { userId: 'someone-else' } }), res);
        expect(res._status).toBe(200);
        expect(supabase.auth.admin.deleteUser).toHaveBeenCalledWith('me');
    });
});

describe('API: toss-disconnect', () => {
    const original = process.env.TOSS_DISCONNECT_BASIC_AUTH;
    beforeEach(() => { vi.resetModules(); });
    afterEach(() => { process.env.TOSS_DISCONNECT_BASIC_AUTH = original; });

    it('refuses every request when the secret is not configured', async () => {
        delete process.env.TOSS_DISCONNECT_BASIC_AUTH;
        const { supabase } = mockSupabase();
        vi.doMock('@/lib/supabase', () => ({ createSupabaseServerClient: () => supabase }));
        const { default: handler } = await import('../pages/api/auth/toss-disconnect');
        const res = mockRes();
        await handler(mockReq({ body: { userKey: '123' } }), res);
        expect(res._status).toBe(503);
        expect(supabase.auth.admin.deleteUser).not.toHaveBeenCalled();
    });

    it('rejects a wrong Basic token', async () => {
        process.env.TOSS_DISCONNECT_BASIC_AUTH = 'secret';
        const { supabase } = mockSupabase();
        vi.doMock('@/lib/supabase', () => ({ createSupabaseServerClient: () => supabase }));
        const { default: handler } = await import('../pages/api/auth/toss-disconnect');
        const res = mockRes();
        await handler(mockReq({ headers: { authorization: 'Basic wrong' }, body: { userKey: '123' } }), res);
        expect(res._status).toBe(401);
        expect(supabase.auth.admin.deleteUser).not.toHaveBeenCalled();
    });

    it('accepts a base64-encoded header whose decoded value matches the console value', async () => {
        process.env.TOSS_DISCONNECT_BASIC_AUTH = 'refine:secret';
        const { supabase } = mockSupabase();
        vi.doMock('@/lib/supabase', () => ({ createSupabaseServerClient: () => supabase }));
        const { default: handler } = await import('../pages/api/auth/toss-disconnect');
        const res = mockRes();
        const header = `Basic ${Buffer.from('refine:secret').toString('base64')}`;
        await handler(mockReq({ headers: { authorization: header }, body: { userKey: '123' } }), res);
        expect(res._status).toBe(200);
        expect(supabase.auth.admin.deleteUser).toHaveBeenCalledWith('toss-user-id');
    });

    it('deletes the mapped Toss user with the right token', async () => {
        process.env.TOSS_DISCONNECT_BASIC_AUTH = 'secret';
        const { supabase } = mockSupabase();
        vi.doMock('@/lib/supabase', () => ({ createSupabaseServerClient: () => supabase }));
        const { default: handler } = await import('../pages/api/auth/toss-disconnect');
        const res = mockRes();
        await handler(mockReq({ headers: { authorization: 'Basic secret' }, body: { userKey: '123' } }), res);
        expect(res._status).toBe(200);
        expect(supabase.auth.admin.generateLink).toHaveBeenCalledWith({ type: 'magiclink', email: 'toss_123@toss.refine.app' });
        expect(supabase.auth.admin.deleteUser).toHaveBeenCalledWith('toss-user-id');
    });
});
