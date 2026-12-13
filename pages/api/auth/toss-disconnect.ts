import crypto from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClient } from '@/lib/supabase';
import { deleteUserAccount } from '@/lib/server/delete-account';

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

  // 미설정 시 거부 (열어두면 누구나 userKey만으로 계정을 삭제할 수 있음)
  const expectedAuth = process.env.TOSS_DISCONNECT_BASIC_AUTH?.trim();
  if (!expectedAuth) {
    console.error('TOSS_DISCONNECT_BASIC_AUTH is not configured');
    return res.status(503).json({ error: 'Disconnect callback is not configured' });
  }
  const authHeader = (req.headers.authorization || '').trim();
  const rawToken = expectedAuth.replace(/^Basic\s+/i, '');
  const expectedBasic = `Basic ${rawToken}`;
  // 토스 문서: 헤더는 base64 인코딩, 디코딩 값이 콘솔 입력값과 같아야 함. env에 원문/인코딩값 어느 쪽을 넣어도 통과
  const headerToken = authHeader.replace(/^Basic\s+/i, '');
  const decodedHeader = Buffer.from(headerToken, 'base64').toString('utf8');
  if (
    !safeCompare(authHeader, expectedBasic) &&
    !safeCompare(authHeader, rawToken) &&
    !safeCompare(decodedHeader, rawToken)
  ) {
    return res.status(401).json({ error: 'Unauthorized' });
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
      await deleteUserAccount(supabaseAdmin, userId);
    }

    return res.status(200).json({ success: true });
  } catch (error: unknown) {
    console.error('Toss disconnect error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
}
