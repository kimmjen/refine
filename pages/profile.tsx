import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Image from 'next/image';
import { ArrowLeft, Download, LogOut, Loader2, Moon, Sun, Monitor, Tag, Languages, ChevronRight, Bookmark, CheckCircle2, FolderHeart, Trash2 } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/contexts/AuthContext';
import { createSupabaseBrowserClient } from '@/lib/supabase';
import { apiUrl } from '@/lib/api-url';
import { isTossApp } from '@/lib/toss';
import { BusinessInfoFooter } from '@/components/common/LegalDocument';
import { APP_VERSION } from '@/lib/constants';
import LayoutShell from '@/components/layout/LayoutShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import nextI18NextConfig from '@/next-i18next.config.js';
import type { GetStaticProps } from 'next';

// 통계는 클라이언트에서 user_id로 조회 (서버 클라이언트는 RLS를 우회하므로 SSR에서 쓰면 전체 사용자 합계가 노출됨)
export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: await serverSideTranslations(locale ?? nextI18NextConfig.i18n.defaultLocale, ['common'], nextI18NextConfig),
});

interface UserStats {
  totalLinks: number;
  readLinks: number;
  unreadLinks: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, session, isLoading, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [loadingStats, setLoadingStats] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const { t } = useTranslation('common');
  const inTossApp = isTossApp();

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!isLoading && !user) router.replace('/auth/login');
  }, [user, isLoading, router]);

  // Fetch stats
  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      const supabase = createSupabaseBrowserClient();
      const [totalRes, readRes] = await Promise.all([
        supabase.from('shared_links').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('shared_links').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('is_read', true),
      ]);
      if (totalRes.error) {
        setLoadingStats(false);
        return;
      }
      const totalLinks = totalRes.count || 0;
      const readLinks = readRes.count || 0;
      setStats({ totalLinks, readLinks, unreadLinks: totalLinks - readLinks });
      setLoadingStats(false);
    };
    if (user) fetchStats();
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const handleExport = async () => {
    if (!user) return;
    setIsExporting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: links } = await supabase
        .from('shared_links')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      const blob = new Blob([JSON.stringify({ user, links: links || [] }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `refine-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!user) return;
    setIsExporting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: links } = await supabase
        .from('shared_links')
        .select('id,title,url,platform,category,is_read,created_at,description')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      const rows = links || [];
      const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const header = ['id', 'title', 'url', 'platform', 'category', 'is_read', 'created_at', 'description'].join(',');
      const lines = rows.map((r) =>
        [r.id, r.title, r.url, r.platform, r.category, r.is_read, r.created_at, r.description].map(escapeCsv).join(',')
      );
      const csv = `\uFEFF${[header, ...lines].join('\n')}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `refine-export-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!session) return;
    if (!confirm(t('confirm_delete_account'))) return;
    setIsDeletingAccount(true);
    try {
      const res = await fetch(apiUrl('/api/delete-account'), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error('Delete account failed');
      // 계정이 이미 삭제돼 서버 로그아웃은 실패할 수 있음 → 로컬 세션만 정리
      await signOut().catch(() => {});
      router.replace('/');
    } catch {
      alert(t('delete_account_failed'));
      setIsDeletingAccount(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!session) return;
    if (!confirm(t('confirm_delete_all'))) return;
    setIsDeletingAll(true);
    try {
      const res = await fetch(apiUrl('/api/delete-link'), {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ all: true }),
      });
      if (!res.ok) throw new Error('Delete all failed');
      setStats({ totalLinks: 0, readLinks: 0, unreadLinks: 0 });
      alert(t('deleted_success'));
    } finally {
      setIsDeletingAll(false);
    }
  };

  const isTossUser = user?.user_metadata?.provider === 'toss';
  const userName = user?.user_metadata?.full_name || (!isTossUser && user?.email?.split('@')[0]) || 'Refine';
  const userAvatar = user?.user_metadata?.avatar_url;
  // 토스 계정의 이메일은 내부용 가상 주소(toss_<key>@toss.refine.app)라 표시하지 않음
  const userEmail = isTossUser ? '' : user?.email || '';
  const createdAt = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  const themeOptions = [
    { value: 'light', label: t('settings_theme_light'), icon: Sun },
    { value: 'dark', label: t('settings_theme_dark'), icon: Moon },
    { value: 'system', label: t('settings_theme_system'), icon: Monitor },
  ];

  return (
    <>
      <Head>
        <title>{t('settings')} - Refine</title>
      </Head>
      <LayoutShell>
        <div className="max-w-md mx-auto px-4 pt-2 pb-20 space-y-4">
          {/* 상단 백버튼 */}
          {!inTossApp && (
            <div className="flex items-center justify-between mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
                className="h-9 px-3 -ml-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft size={18} />
                <span className="text-xs font-medium">{t('go_back')}</span>
              </Button>
              <span className="text-sm font-semibold pr-2">{t('settings')}</span>
            </div>
          )}

          {/* 1. 프로필 카드 */}
          <Card className="rounded-2xl border border-border shadow-xs overflow-hidden">
            <CardContent className="p-5 flex items-center gap-4">
              {userAvatar ? (
                <Image
                  src={userAvatar}
                  alt={userName}
                  width={60}
                  height={60}
                  className="rounded-full border border-border object-cover shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold shrink-0">
                  {userName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-base font-bold text-foreground truncate">{userName}</h1>
                {userEmail && <p className="text-xs text-muted-foreground truncate">{userEmail}</p>}
                {createdAt && <p className="text-[11px] text-muted-foreground/70 mt-0.5">{t('settings_joined', { date: createdAt })}</p>}
              </div>
            </CardContent>

            {/* 통계 바 */}
            <div className="grid grid-cols-3 border-t border-border bg-muted/40 py-3 text-center">
              <div className="border-r border-border">
                <p className="text-sm font-bold text-foreground">{loadingStats ? '-' : stats?.totalLinks ?? 0}</p>
                <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1 mt-0.5">
                  <Bookmark size={10} /> {t('settings_total')}
                </p>
              </div>
              <div className="border-r border-border">
                <p className="text-sm font-bold text-primary">{loadingStats ? '-' : stats?.readLinks ?? 0}</p>
                <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1 mt-0.5">
                  <CheckCircle2 size={10} /> {t('settings_read')}
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-amber-500">{loadingStats ? '-' : stats?.unreadLinks ?? 0}</p>
                <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1 mt-0.5">
                  <FolderHeart size={10} /> {t('settings_unread')}
                </p>
              </div>
            </div>
          </Card>

          {/* 2. 화면 테마 설정 */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] font-semibold text-muted-foreground px-1 uppercase tracking-wider">
              {t('settings_theme')}
            </span>
            <Card className="rounded-2xl border border-border shadow-xs p-1.5 bg-card">
              {mounted ? (
                <div className="grid grid-cols-3 gap-1">
                  {themeOptions.map((opt) => {
                    const isActive = theme === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTheme(opt.value)}
                        className={cn(
                          "flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                      >
                        <opt.icon size={14} />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="h-10 bg-muted/40 rounded-xl animate-pulse" />
              )}
            </Card>
          </div>

          {/* 3. 언어 설정 */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] font-semibold text-muted-foreground px-1 uppercase tracking-wider">
              {t('settings_ai_language')}
            </span>
            <Card className="rounded-2xl border border-border shadow-xs p-1.5 bg-card">
              <div className="grid grid-cols-2 gap-1">
                {[
                  { value: 'ko', label: '한국어' },
                  { value: 'en', label: 'English' },
                ].map((lang) => {
                  const isActive = (router.locale || 'ko') === lang.value;
                  return (
                    <button
                      key={lang.value}
                      type="button"
                      onClick={() => router.push(router.pathname, router.asPath, { locale: lang.value })}
                      className={cn(
                        "flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <Languages size={13} />
                      <span>{lang.label}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* 4. 링크 관리 및 데이터 */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] font-semibold text-muted-foreground px-1 uppercase tracking-wider">
              {t('settings_actions')}
            </span>
            <Card className="rounded-2xl border border-border shadow-xs overflow-hidden divide-y divide-border">
              <Link
                href="/categories"
                className="flex items-center justify-between p-3.5 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Tag size={15} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{t('category_management')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('category_management_desc')}</p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground/60" />
              </Link>

              <button
                type="button"
                onClick={handleExport}
                disabled={isExporting}
                className="w-full flex items-center justify-between p-3.5 hover:bg-muted/50 transition-colors text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center">
                    {isExporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{t('settings_export')} (JSON)</p>
                    <p className="text-[11px] text-muted-foreground">{t('export_json_desc')}</p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground/60" />
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={isExporting}
                className="w-full flex items-center justify-between p-3.5 hover:bg-muted/50 transition-colors text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center">
                    {isExporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{t('export_csv')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('export_csv_desc')}</p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground/60" />
              </button>

              <button
                type="button"
                onClick={handleDeleteAll}
                disabled={isDeletingAll || (stats?.totalLinks ?? 0) === 0}
                className="w-full flex items-center justify-between p-3.5 hover:bg-destructive/5 transition-colors text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
                    {isDeletingAll ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-destructive">{t('delete_all')}</p>
                    <p className="text-[11px] text-muted-foreground">{t('delete_all_desc')}</p>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground/60" />
              </button>
            </Card>
          </div>

          {/* 5. 계정 및 로그아웃 */}
          <div className="pt-2">
            <Card className="rounded-2xl border border-border shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 p-3 text-destructive hover:bg-destructive/10 transition-colors text-xs font-semibold"
              >
                <LogOut size={15} />
                <span>{t('sign_out')}</span>
              </button>
            </Card>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDeleteAccount}
              disabled={isDeletingAccount}
              className="w-full mt-2 text-[11px] text-muted-foreground hover:text-destructive"
            >
              {isDeletingAccount && <Loader2 size={12} className="animate-spin" />}
              {t('delete_account')}
            </Button>
          </div>

          {/* 6. 약관·사업자 정보 */}
          <div className="pt-2 text-center space-y-3">
            <div className="flex justify-center gap-4 text-[11px] text-muted-foreground">
              <Link href="/legal/terms" className="hover:text-foreground">{t('terms_of_service')}</Link>
              <Link href="/legal/privacy" className="font-semibold hover:text-foreground">{t('privacy_policy')}</Link>
            </div>
            <BusinessInfoFooter className="text-left" />
            <p className="text-[10px] text-muted-foreground/70">{t('app_version', { version: APP_VERSION })}</p>
          </div>
        </div>
      </LayoutShell>
    </>
  );
}
