import crypto from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClient } from '@/lib/supabase';

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * GET | POST /api/auth/toss-disconnect
 * 앱인토스 회원 탈퇴 / 연결 끊기 콜백 엔드포인트.
 * 토스 서버가 userKey를 전달하면 해당 토스 계정의 링크·카테고리·유저 정보를 파기한다.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expectedAuth = process.env.TOSS_DISCONNECT_BASIC_AUTH?.trim();
  if (expectedAuth) {
    const authHeader = (req.headers.authorization || '').trim();
    const rawToken = expectedAuth.replace(/^Basic\s+/i, '');
    const expectedBasic = `Basic ${rawToken}`;
    if (!safeCompare(authHeader, expectedBasic) && !safeCompare(authHeader, rawToken)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  const rawUserKey =
    req.method === 'GET' ? req.query.userKey : (req.body?.userKey ?? req.query.userKey);
  const userKey = rawUserKey !== undefined && rawUserKey !== null ? String(rawUserKey).trim() : '';

  if (!userKey) {
    return res.status(400).json({ error: 'userKey is required' });
  }

  try {
    const supabaseAdmin = createSupabaseServerClient();
    const syntheticEmail = `toss_${userKey}@toss.refine.app`;

    const { data: linkData } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: syntheticEmail,
    });

    const userId = linkData?.user?.id;
    if (userId) {
      await supabaseAdmin.from('links').delete().eq('user_id', userId);
      await supabaseAdmin.from('categories').delete().eq('user_id', userId);
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (deleteError) {
        console.error('Toss disconnect deleteUser error:', deleteError);
        return res.status(500).json({ error: 'Failed to delete user' });
      }
    }

    return res.status(200).json({ success: true });
  } catch (error: unknown) {
    console.error('Toss disconnect error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
}
