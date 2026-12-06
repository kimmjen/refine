/**
 * API 요청 URL 생성 헬퍼
 * Vercel(동일 오리진)에서는 상대 경로(`/api/...`)를 사용하고,
 * 앱인토스 정적 번들(`NEXT_PUBLIC_API_BASE_URL` 설정 시)에서는 원격 API 서버로 요청한다.
 */
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}
