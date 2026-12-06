import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import { Plus, LayoutGrid, List as ListIcon, Search, X, Loader2, Eye, EyeOff, RefreshCcw, ArrowUpDown, AlertCircle, CheckSquare, Trash2, Download } from 'lucide-react';
import LayoutShell from '@/components/layout/LayoutShell';
import LinkCard from '@/components/modules/LinkCard';
import { cn } from '@/lib/utils';
import { CATEGORIES, MAX_LINKS_PER_USER } from '@/lib/constants';
import { DEMO_LINKS } from '@/lib/dummy-data';
import { useAuth } from '@/contexts/AuthContext';
import { createSupabaseBrowserClient } from '@/lib/supabase';
import { apiUrl } from '@/lib/api-url';
import { useLinks } from '@/hooks/useLinks';
import { useToast } from '@/components/common/Toast';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
import nextI18NextConfig from '@/next-i18next.config.js';

export const getStaticProps = async ({ locale }: { locale?: string }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? 'en', ['common'], nextI18NextConfig)),
  },
});

const AddLinkModal = dynamic(() => import('@/components/modules/AddLinkModal'), {
  loading: () => null,
  ssr: false
});

const IOSGuideModal = dynamic(() => import('@/components/modules/iOSGuideModal'), {
  loading: () => null,
  ssr: false
});

export default function Home() {
  const router = useRouter();
  const { user, session, isLoading: authLoading } = useAuth();
  const { t } = useTranslation('common');

  const { toast } = useToast();

  // UI-only state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isiOSGuideOpen, setIsiOSGuideOpen] = useState(false);
  const [isiOS, setIsiOS] = useState(false);
  const [prefilledUrl, setPrefilledUrl] = useState<string | undefined>(undefined);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showRead, setShowRead] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'created_at' | 'title' | 'platform' | 'category'>('created_at');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  // Data logic — delegated to custom hook
  const {
    links, isLoadingLinks, isLoadingMore, hasMore,
    totalCount, readCount, unreadCount, page,
    error: linksError, loadMoreRef, refresh, toggleRead,
  } = useLinks({ showRead, selectedCategory, searchQuery, sortBy, sortOrder });

  useEffect(() => {
    setIsiOS(/iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);

  const handleQuickSave = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text?.trim() ?? '';
      if (!trimmed) {
        toast(t('clipboard_empty'), 'info');
        return;
      }
      try {
        new URL(trimmed);
      } catch {
        toast(t('clipboard_not_url'), 'info');
        return;
      }
      setPrefilledUrl(trimmed);
      setIsModalOpen(true);
    } catch {
      toast(t('clipboard_read_failed'), 'error');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setPrefilledUrl(undefined);
  };

  const isGuest = !authLoading && !user;

  const filteredDemoLinks = DEMO_LINKS
    .filter((item) => {
      if (!showRead && item.is_read) return false;
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.title || ''} ${item.description || ''} ${item.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dir = sortOrder === 'asc' ? 1 : -1;
      if (sortBy === 'created_at') {
        return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir;
      }
      return String(a[sortBy] || '').localeCompare(String(b[sortBy] || '')) * dir;
    });

  const displayLinks = isGuest ? filteredDemoLinks : links;
  const displayTotalCount = isGuest ? DEMO_LINKS.length : totalCount;
  const displayLoading = isGuest ? false : isLoadingLinks;
  const displayError = isGuest ? null : linksError;

  const handleOpenAddModal = () => {
    if (isGuest) {
      router.push('/auth/login');
      return;
    }
    setIsModalOpen(true);
  };

  const handleToggleRead = (linkId: number, currentIsRead: boolean) => {
    if (isGuest) {
      router.push('/auth/login');
      return;
    }
    toggleRead(linkId, currentIsRead);
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const handleSelectAll = () => {
    const allVisibleIds = displayLinks.map((l) => l.id);
    if (selectedIds.length === allVisibleIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allVisibleIds);
    }
  };

  const handleDeleteSelected = async () => {
    if (!session || selectedIds.length === 0) return;
    if (!confirm(t('confirm_delete_selected', { count: selectedIds.length }))) return;
    setIsDeletingBulk(true);
    try {
      const res = await fetch(apiUrl('/api/delete-link'), {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (!res.ok) throw new Error('Delete failed');
      toast(t('deleted_success'), 'success');
      exitSelectionMode();
      refresh();
    } catch {
      toast('Failed to delete', 'error');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!session) return;
    if (!confirm(t('confirm_delete_all'))) return;
    setIsDeletingBulk(true);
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
      toast(t('deleted_success'), 'success');
      exitSelectionMode();
      refresh();
    } catch {
      toast('Failed to delete all', 'error');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      let rows = DEMO_LINKS;
      if (!isGuest && user) {
        const supabase = createSupabaseBrowserClient();
        const { data, error } = await supabase
          .from('shared_links')
          .select('id,url,title,description,platform,category,is_read,created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        rows = (data || []) as typeof DEMO_LINKS;
      }

      const dateTag = new Date().toISOString().slice(0, 10);
      let content = '';
      let mime = 'application/json;charset=utf-8';
      let filename = `refine-links-${dateTag}.json`;

      if (format === 'json') {
        content = JSON.stringify(rows, null, 2);
      } else {
        const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const header = ['id', 'title', 'url', 'platform', 'category', 'is_read', 'created_at', 'description'].join(',');
        const lines = rows.map((r) =>
          [r.id, r.title, r.url, r.platform, r.category, r.is_read, r.created_at, r.description].map(escapeCsv).join(',')
        );
        content = `\uFEFF${[header, ...lines].join('\n')}`;
        mime = 'text/csv;charset=utf-8';
        filename = `refine-links-${dateTag}.csv`;
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast('Export failed', 'error');
    }
  };

  return (
    <LayoutShell title="Library | Refine">
      <AddLinkModal isOpen={isModalOpen} onClose={handleModalClose} onSuccess={refresh} initialUrl={prefilledUrl} />
      <IOSGuideModal isOpen={isiOSGuideOpen} onClose={() => setIsiOSGuideOpen(false)} />

      <div className="max-w-6xl mx-auto pt-2 px-3 sm:px-4 pb-20 space-y-4">
        {isGuest && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs">
            <span className="text-muted-foreground">{t('guest_preview_banner')}</span>
            <Button size="sm" variant="secondary" onClick={() => router.push('/auth/login')} className="h-7 px-3 text-xs shrink-0">
              {t('sign_in')}
            </Button>
          </div>
        )}

        {/* Controls Row */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-foreground">{t('all_links')}</h2>
            <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-semibold">
              {isGuest ? displayTotalCount : `${displayTotalCount} / ${MAX_LINKS_PER_USER}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!isGuest && displayLinks.length > 0 && (
              <Button
                variant={selectionMode ? "secondary" : "outline"}
                size="sm"
                onClick={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
                className="h-8 px-2.5 text-xs gap-1 rounded-lg"
              >
                <CheckSquare size={13} />
                <span className="hidden sm:inline">{selectionMode ? t('cancel') : t('select_mode')}</span>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs gap-1" aria-label={t('export_links')}>
                  <Download size={13} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 rounded-xl p-1">
                <DropdownMenuItem onClick={() => handleExport('json')} className="rounded-lg text-xs">
                  {t('export_json')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('csv')} className="rounded-lg text-xs">
                  {t('export_csv')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button 
              onClick={handleOpenAddModal} 
              size="sm" 
              className="h-8 px-3 text-xs font-semibold gap-1 rounded-lg"
            >
              <Plus size={14} /> {t('add_link')}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs gap-1">
                  <ArrowUpDown size={12} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 rounded-xl p-1">
                <DropdownMenuItem onClick={() => { setSortBy('created_at'); setSortOrder('desc'); }} className="rounded-lg text-xs">
                  {t('sort_newest_first')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortBy('created_at'); setSortOrder('asc'); }} className="rounded-lg text-xs">
                  {t('sort_oldest_first')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortBy('title'); setSortOrder('asc'); }} className="rounded-lg text-xs">
                  {t('sort_title_az')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortBy('title'); setSortOrder('desc'); }} className="rounded-lg text-xs">
                  {t('sort_title_za')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'grid' | 'list')} className="h-8 bg-muted rounded-md p-0.5">
              <TabsList className="bg-transparent h-full">
                <TabsTrigger value="grid" className="h-full px-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-sm"><LayoutGrid size={13} /></TabsTrigger>
                <TabsTrigger value="list" className="h-full px-2 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-sm"><ListIcon size={13} /></TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Selection Action Bar */}
        {selectionMode && !isGuest && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs">
            <span className="font-medium text-foreground">
              {t('selected_count', { count: selectedIds.length })}
            </span>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={handleSelectAll} className="h-7 px-2.5 text-xs">
                {t('select_all')}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={selectedIds.length === 0 || isDeletingBulk}
                onClick={handleDeleteSelected}
                className="h-7 px-2.5 text-xs gap-1"
              >
                <Trash2 size={12} /> {t('delete_selected')}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={isDeletingBulk}
                onClick={handleDeleteAll}
                className="h-7 px-2.5 text-xs text-destructive hover:text-destructive"
              >
                {t('delete_all')}
              </Button>
            </div>
          </div>
        )}

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-grow">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input placeholder={t('search')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-9 pl-8 pr-8 text-sm rounded-md" />
            {searchQuery && <Button variant="ghost" size="icon" onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground hover:text-foreground"><X size={14} /></Button>}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowRead(!showRead)} className={cn("h-9 px-3 text-xs gap-1.5", !showRead && "bg-muted")}>
              {showRead ? <Eye size={14} /> : <EyeOff size={14} />}
              {showRead ? t('all_links') : t('unread')}
            </Button>
            <Button variant="outline" size="icon" onClick={refresh} className="h-9 w-9"><RefreshCcw size={14} /></Button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide -mx-3 px-3 sm:mx-0 sm:px-0">
          <Button variant={selectedCategory === null ? "secondary" : "ghost"} size="sm" onClick={() => setSelectedCategory(null)} className="h-7 px-2.5 text-[10px] font-medium rounded-md shrink-0">{t('all')}</Button>
          {CATEGORIES.map(cat => (
            <Button key={cat} variant={selectedCategory === cat ? "secondary" : "ghost"} size="sm" onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)} className="h-7 px-2.5 text-[10px] font-medium rounded-md shrink-0">{cat}</Button>
          ))}
        </div>

        {/* Content */}
        {displayLoading ? (
          <div className={cn("grid gap-3", viewMode === 'grid' ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-1")}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-lg border border-border/50 overflow-hidden">
                {viewMode === 'grid' ? (
                  <>
                    <div className="aspect-[16/9] bg-muted" />
                    <div className="p-3 space-y-2">
                      <div className="h-3 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-3 p-3">
                    <div className="h-4 w-4 bg-muted rounded" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-muted rounded w-2/3" />
                      <div className="h-2.5 bg-muted rounded w-1/3" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : displayError ? (
          <div className="flex flex-col items-center justify-center py-20 border border-dashed border-destructive/30 rounded-lg gap-3">
            <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <p className="text-sm font-medium text-destructive">{displayError}</p>
            <Button size="sm" variant="outline" className="mt-2" onClick={refresh}>{t('admin_refresh')}</Button>
          </div>
        ) : displayLinks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 border border-dashed border-border rounded-lg gap-3">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
              <Search className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">{t('no_items_found')}</p>
            <p className="text-xs text-muted-foreground/70">
              {searchQuery || selectedCategory ? t('try_adjusting_filters') : t('start_adding_link')}
            </p>
            {!searchQuery && !selectedCategory && (
              <Button size="sm" className="mt-2" onClick={handleOpenAddModal}>
                <Plus className="h-4 w-4 mr-1" /> {t('add_link')}
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className={cn("grid gap-3", viewMode === 'grid' ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-1")}>
              {displayLinks.map((link, i) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  delay={i}
                  onToggleRead={handleToggleRead}
                  viewMode={viewMode}
                  selectionMode={selectionMode}
                  isSelected={selectedIds.includes(link.id)}
                  onSelectToggle={toggleSelect}
                />
              ))}
            </div>

            {/* Infinite Scroll Trigger */}
            {!isGuest && (
              <div ref={loadMoreRef} className="py-4 flex justify-center">
                {isLoadingMore && <Loader2 className="animate-spin text-muted-foreground" size={20} />}
                {!hasMore && links.length > 20 && (
                  <p className="text-xs text-muted-foreground">{t('all_items_loaded', { count: totalCount })}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </LayoutShell>
  );
}
