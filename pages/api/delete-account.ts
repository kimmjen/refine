import type { NextApiRequest, NextApiResponse } from 'next';
import { getAuthUser } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase';
import { applyRateLimit } from '@/lib/server/rate-limit';
import { deleteUserAccount } from '@/lib/server/delete-account';

/**
 * POST /api/delete-account
 * 회원탈퇴: 로그인한 본인의 링크·카테고리·설정·업로드 이미지와 계정을 모두 삭제한다.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!applyRateLimit(user.id, res)) return;

  try {
    await deleteUserAccount(createSupabaseServerClient(), user.id);
    return res.status(200).json({ success: true });
  } catch (error: unknown) {
    console.error('Delete account error:', error);
    return res.status(500).json({ error: 'Failed to delete account' });
  }
}
