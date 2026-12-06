import Head from 'next/head';
import { WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import RefineLogo from '@/components/common/RefineLogo';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import nextI18NextConfig from '@/next-i18next.config.js';
import type { GetStaticProps } from 'next';

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? nextI18NextConfig.i18n.defaultLocale, ['common'], nextI18NextConfig)),
  },
});

export default function OfflinePage() {
  const { t } = useTranslation('common');

  return (
    <>
      <Head>
        <title>{t('offline_title')} | Refine</title>
      </Head>
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
        <div className="mb-8 opacity-80">
          <RefineLogo size={24} />
        </div>
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
          <WifiOff className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="text-lg font-semibold mb-2">{t('offline_title')}</h1>
        <p className="text-sm text-muted-foreground max-w-xs mb-6">
          {t('offline_description')}
        </p>
        <Button onClick={() => window.location.reload()} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          {t('offline_retry')}
        </Button>
      </div>
    </>
  );
}
