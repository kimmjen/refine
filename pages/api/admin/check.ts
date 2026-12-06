import { NextApiRequest, NextApiResponse } from 'next';
import { getAuthUser, isAdminUser } from '@/lib/auth';

/**
 * GET /api/admin/check
 * 현재 로그인한 유저가 admin인지 확인
 * Returns: { isAdmin: boolean }
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const user = await getAuthUser(req);
    if (!user) {
        return res.status(200).json({ isAdmin: false });
    }

    return res.status(200).json({ isAdmin: await isAdminUser(user.id) });
}
