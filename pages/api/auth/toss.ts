import https from 'node:https';
import type { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClient } from '@/lib/supabase';

const TOSS_API_BASE = (process.env.TOSS_API_BASE_URL || 'https://apps-in-toss-api.toss.im').replace(/\/$/, '');

function decodePem(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (trimmed.includes('-----BEGIN ')) {
    return trimmed.replace(/\\n/g, '\n');
  }
  // Base64-encoded PEM 지원 (Vercel 환경변수용)
  return Buffer.from(trimmed, 'base64').toString('utf8');
}

function requestWithMtls<T>(
  url: string,
  options: { method: 'GET' | 'POST'; headers?: Record<string, string>; body?: string; cert: string; key: string }
): Promise<{ status: number; data: T }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: options.method,
        headers: options.headers,
        cert: options.cert,
        key: options.key,
        timeout: 5000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          try {
            resolve({ status: res.statusCode || 500, data: JSON.parse(text) as T });
          } catch {
            reject(new Error(`Invalid JSON from Toss API (${res.statusCode}): ${text.slice(0, 200)}`));
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('Toss API request timeout')));
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

interface TossGenerateTokenResponse {
  resultType: 'SUCCESS' | 'FAIL';
  success?: { accessToken: string; refreshToken: string; expiresIn: number; tokenType: string };
  error?: { errorCode?: string; reason?: string };
}

interface TossLoginMeResponse {
  resultType: 'SUCCESS' | 'FAIL';
  success?: { userKey: number; email?: string | null; name?: string | null };
  error?: { errorCode?: string; reason?: string };
}

/**
 * POST /api/auth/toss
 * 앱인토스 appLogin()으로 발급받은 authorizationCode를 mTLS로 토스 서버에 검증한 뒤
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

  const cert = decodePem(process.env.TOSS_MTLS_CERT);
  const key = decodePem(process.env.TOSS_MTLS_KEY);

  if (!cert || !key) {
    return res.status(501).json({
      error: 'Toss mTLS certificate is not configured (TOSS_MTLS_CERT, TOSS_MTLS_KEY).',
    });
  }

  try {
    // 1. 토스 인가코드로 액세스 토큰 교환 (mTLS)
    const tokenRes = await requestWithMtls<TossGenerateTokenResponse>(
      `${TOSS_API_BASE}/api-partner/v1/apps-in-toss/user/oauth2/generate-token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorizationCode,
          referrer: referrer || 'DEFAULT',
        }),
        cert,
        key,
      }
    );

    const accessToken = tokenRes.data?.success?.accessToken;
    if (tokenRes.status >= 400 || tokenRes.data?.resultType !== 'SUCCESS' || !accessToken) {
      return res.status(401).json({
        error: tokenRes.data?.error?.reason || 'Failed to exchange Toss token',
        errorCode: tokenRes.data?.error?.errorCode,
      });
    }

    // 2. 토스 사용자 식별키 조회 (mTLS)
    const meRes = await requestWithMtls<TossLoginMeResponse>(
      `${TOSS_API_BASE}/api-partner/v1/apps-in-toss/user/oauth2/login-me`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
        cert,
        key,
      }
    );

    const userKey = meRes.data?.success?.userKey;
    if (meRes.status >= 400 || meRes.data?.resultType !== 'SUCCESS' || !userKey) {
      return res.status(401).json({
        error: meRes.data?.error?.reason || 'Failed to fetch Toss user profile',
        errorCode: meRes.data?.error?.errorCode,
      });
    }

    // 3. Supabase 유저 매핑 및 세션 발급
    const supabaseAdmin = createSupabaseServerClient();
    const syntheticEmail = `toss_${userKey}@toss.refine.app`;

    await supabaseAdmin.auth.admin.createUser({
      email: syntheticEmail,
      email_confirm: true,
      user_metadata: {
        provider: 'toss',
        toss_user_key: String(userKey),
        full_name: meRes.data.success?.name || `Toss_${String(userKey).slice(-4)}`,
      },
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
