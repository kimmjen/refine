import type { GetStaticProps } from 'next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import nextI18NextConfig from '@/next-i18next.config.js';

// /link/?id=123 — 토스 정적 번들용 링크 상세 (lib/toss.ts linkDetailHref). 화면은 [id].tsx와 동일, id는 router.query에서 읽음
export { default } from './[id]';

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: await serverSideTranslations(locale ?? nextI18NextConfig.i18n.defaultLocale, ['common'], nextI18NextConfig),
});
