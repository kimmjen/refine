import type { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClient } from '@/lib/supabase';

/**
 * POST /api/auth/toss
 * 앱인토스 appLogin()으로 발급받은 authorizationCode를 토스 서버에서 검증한 뒤
 * 대응되는 Supabase 계정의 세션 토큰(access_token, refresh_token)을 반환한다.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { authorizationCode, referrer } = req.body ?? {};
  if (!authorizationCode || typeof authorizationCode !== 'string') {
    return res.status(400).json({ error: 'authorizationCode is required' });
  }

  const tossApiBase = process.env.TOSS_API_BASE_URL;
  const tossClientId = process.env.TOSS_CLIENT_ID;
  const tossClientSecret = process.env.TOSS_CLIENT_SECRET;

  if (!tossApiBase || !tossClientId || !tossClientSecret) {
    return res.status(501).json({
      error: 'Toss login server credentials are not configured yet (TOSS_API_BASE_URL, TOSS_CLIENT_ID, TOSS_CLIENT_SECRET).',
    });
  }

  try {
    // 1. 토스 인가코드로 액세스 토큰 교환
    const tokenRes = await fetch(`${tossApiBase.replace(/\/$/, '')}/api-partner/v1/apps-in-toss/user/oauth2/generate-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorizationCode,
        referrer: referrer || 'DEFAULT',
        clientId: tossClientId,
        clientSecret: tossClientSecret,
      }),
      signal: AbortSignal.timeout(5000),
    });

    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson?.success?.accessToken;
    if (!tokenRes.ok || !accessToken) {
      return res.status(401).json({ error: tokenJson?.error?.reason || 'Failed to exchange Toss token' });
    }

    // 2. 토스 사용자 식별키 조회
    const meRes = await fetch(`${tossApiBase.replace(/\/$/, '')}/api-partner/v1/apps-in-toss/user/oauth2/login-me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5000),
    });
    const meJson = await meRes.json();
    const userKey = meJson?.success?.userKey;
    if (!meRes.ok || !userKey) {
      return res.status(401).json({ error: 'Failed to fetch Toss user profile' });
    }

    // 3. Supabase 유저 매핑 및 세션 발급
    const supabaseAdmin = createSupabaseServerClient();
    const syntheticEmail = `toss_${userKey}@toss.refine.app`;

    await supabaseAdmin.auth.admin.createUser({
      email: syntheticEmail,
      email_confirm: true,
      user_metadata: { provider: 'toss', toss_user_key: String(userKey) },
    }).catch(() => {
      // 이미 가입된 유저면 무시
    });

    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: syntheticEmail,
    });

    const otpToken = linkData?.properties?.hashed_token;
    if (linkError || !otpToken) {
      return res.status(500).json({ error: linkError?.message || 'Failed to generate session link' });
    }

    const { data: sessionData, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
      type: 'magiclink',
      token_hash: otpToken,
    });

    if (verifyError || !sessionData.session) {
      return res.status(500).json({ error: verifyError?.message || 'Failed to verify session' });
    }

    return res.status(200).json({
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
    });
  } catch (error: unknown) {
    console.error('Toss auth error:', error);
    return res.status(500).json({ error: error instanceof Error ? error.message : 'Internal server error' });
  }
}
