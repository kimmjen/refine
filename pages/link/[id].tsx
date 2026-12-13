import React from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import LayoutShell from '@/components/layout/LayoutShell';
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLinkActions } from '@/hooks/useLinkActions';
import LinkDetailCard from '@/components/modules/link/LinkDetailCard';
import CategoryEditModal from '@/components/modules/link/CategoryEditModal';
import { SharedLink, LinkMetadata } from '@/types/db';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import nextI18NextConfig from '@/next-i18next.config.js';
import type { GetServerSideProps } from 'next';

import { getDemoLinkDetail } from '@/lib/dummy-data';
import { apiUrl } from '@/lib/api-url';
import { isTossApp } from '@/lib/toss';

// 링크 데이터는 클라이언트에서 Bearer 토큰으로 /api/link/[id] 호출 (소유자 확인).
// 서버 클라이언트는 RLS를 우회하므로 여기서 조회하면 id만으로 타인 링크가 노출됨.
export const getServerSideProps: GetServerSideProps = async ({ locale }) => {
  return { props: await serverSideTranslations(locale ?? nextI18NextConfig.i18n.defaultLocale, ['common'], nextI18NextConfig) };
};

const createFetcher = (token?: string) => (url: string) =>
  fetch(url, {
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
  }).then((res) => {
    if (!res.ok) throw new Error('Not found');
    return res.json();
  });

interface LinkDetailData {
  link: SharedLink;
  metadata: LinkMetadata | null;
  images: string[];
}

export default function LinkDetail() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const { session, isLoading: authLoading } = useAuth();
  const { id } = router.query;
  const inTossApp = isTossApp();

  const fetcher = React.useMemo(() => createFetcher(session?.access_token), [session?.access_token]);

  const { data, error, isLoading } = useSWR<LinkDetailData>(
    id && session ? apiUrl(`/api/link/${id}`) : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  );

  const demoDetail = !session && id && !Array.isArray(id) ? getDemoLinkDetail(Number(id)) : null;

  const initialLink = data?.link || demoDetail?.link;
  const metadata = data?.metadata || demoDetail?.metadata || null;
  const images = data?.images || demoDetail?.images || [];

  const safeInitialLink = React.useMemo(() => initialLink || {} as SharedLink, [initialLink]);

  const { link, isDeleting, isEditingCategory, setIsEditingCategory, handleDelete, handleCategoryUpdate } = useLinkActions({
    initialLink: safeInitialLink
  });

  // 비로그인 사용자가 데모가 아닌 링크를 열면 불러올 방법이 없으므로 무한 로딩 대신 '없음' 표시
  const guestWithoutData = router.isReady && !authLoading && !session && !demoDetail;

  if (error || guestWithoutData) {
    return (
      <LayoutShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <p className="text-muted-foreground">{t('link_not_found')}</p>
          <Button asChild variant="link" size="sm" className="mt-4"><Link href="/">{t('go_back')}</Link></Button>
        </div>
      </LayoutShell>
    );
  }

  if (isLoading || !initialLink) {
    return (
      <LayoutShell title={t('loading')}>
        <div className="max-w-3xl mx-auto pt-2 px-4 pb-20 space-y-6">
          <div className="space-y-4">
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-8 w-3/4 rounded-md" />
          </div>
          <Skeleton className="aspect-video w-full rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </LayoutShell>
    );
  }

  return (
    <LayoutShell title={link.title || t('link_default_title')}>
      <div className="max-w-2xl mx-auto px-4 pt-1 pb-24 relative">
        {!inTossApp && (
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.back()}
              className="h-9 px-3 -ml-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft size={18} />
              <span className="text-xs font-medium">{t('go_back')}</span>
            </Button>
          </div>
        )}

        <LinkDetailCard
          link={link}
          metadata={metadata}
          images={images}
          onDelete={handleDelete}
          onEditCategory={() => setIsEditingCategory(true)}
          isDeleting={isDeleting}
        />
      </div>

      <CategoryEditModal
        isOpen={isEditingCategory}
        currentCategory={link.category || t('uncategorized')}
        onClose={() => setIsEditingCategory(false)}
        onSelect={handleCategoryUpdate}
      />
    </LayoutShell>
  );
}
