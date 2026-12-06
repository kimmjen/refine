/**
 * 앱인토스(Apps-in-Toss) 웹뷰 환경 감지 및 SDK 브릿지 헬퍼
 * 일반 브라우저(PWA) 환경에서는 안전하게 fallback 동작을 수행한다.
 */

export function isTossWebView(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView);
}

export function isTossApp(): boolean {
  if (process.env.NEXT_PUBLIC_IS_TOSS_APP === 'true') return true;
  return isTossWebView();
}

export async function loginWithTossBridge(): Promise<{ authorizationCode: string; referrer: string }> {
  const { appLogin } = await import('@apps-in-toss/web-framework');
  return appLogin();
}

export async function openExternalUrl(url: string): Promise<void> {
  if (isTossWebView()) {
    try {
      const { Device } = await import('@apps-in-toss/web-framework');
      await Device.openURL(url);
      return;
    } catch {
      // fallback to window.open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
