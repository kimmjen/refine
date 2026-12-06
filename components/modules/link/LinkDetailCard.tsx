import { useState } from 'react';
import { SharedLink, LinkMetadata } from '@/types/db';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Calendar, MoreVertical, PlayCircle, Share2, Tag, Trash2, Loader2, Edit3, Copy, Check, Globe } from 'lucide-react';
import { formatDate, cn } from '@/lib/utils';
import PlatformIcon from '@/components/common/PlatformIcon';
import ThumbnailFallback from '@/components/common/ThumbnailFallback';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ensureProtocol } from '@/lib/url';
import { useTranslation } from 'next-i18next';

interface LinkDetailCardProps {
  link: SharedLink;
  metadata: LinkMetadata | null;
  images?: string[];
  onDelete?: () => void;
  onEditCategory?: () => void;
  isDeleting?: boolean;
}

export default function LinkDetailCard({
  link,
  metadata,
  images = [],
  onDelete,
  onEditCategory,
  isDeleting = false
}: LinkDetailCardProps) {
  const { t } = useTranslation('common');
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  const displayPlatform = link.platform || 'Website';
  const displayImage = images.length > 0 ? images[0] : link.image_url;
  const hasMultipleImages = images.length > 1;

  // 도메인 추출
  const hostname = (() => {
    try {
      if (!link.url) return '';
      const parsed = new URL(ensureProtocol(link.url));
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return link.url || '';
    }
  })();

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: link.title || 'Shared Link',
          url: link.url || window.location.href,
        });
      } catch (err) {
      }
    } else {
      navigator.clipboard.writeText(link.url || window.location.href);
    }
  };

  const handleCopyUrl = () => {
    if (!link.url) return;
    navigator.clipboard.writeText(ensureProtocol(link.url));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full">
      {/* 1. 메타 태그 & 날짜 & 플랫폼 헤더 */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Badge
          variant="secondary"
          className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-primary/10 text-primary border border-primary/20 cursor-pointer hover:bg-primary/20 transition-colors"
          onClick={onEditCategory}
        >
          {link.category || 'Uncategorized'}
        </Badge>
        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 bg-muted/60 px-2 py-0.5 rounded-full">
          <PlatformIcon platform={displayPlatform} size={12} />
          {displayPlatform}
        </span>
        <span className="text-xs text-muted-foreground/70 flex items-center gap-1 ml-auto">
          <Calendar size={12} />
          {formatDate(link.created_at)}
        </span>
      </div>

      {/* 2. 타이틀 */}
      <h1 className="text-xl md:text-2xl font-bold leading-snug tracking-tight text-foreground mb-4 break-words">
        {link.title || 'Untitled Link'}
      </h1>

      {/* 3. 태그 목록 */}
      {metadata?.ai_tags && metadata.ai_tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-5">
          {metadata.ai_tags.map((tag, i) => (
            <span
              key={i}
              className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border/40"
            >
              <Tag size={11} className="mr-1 opacity-50" />
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* 4. 커버 이미지 / 미디어 */}
      {hasMultipleImages ? (
        <div className="mb-6 rounded-2xl overflow-hidden shadow-sm border border-border/60 bg-muted/20 relative group">
          <Carousel className="w-full">
            <CarouselContent>
              {images.map((img, idx) => {
                const isVideoFile = /\.(mp4|mov|webm|gif)($|\?)/i.test(img);
                return (
                  <CarouselItem key={idx}>
                    <div className="aspect-video w-full flex items-center justify-center bg-black/5 dark:bg-white/5">
                      {isVideoFile ? (
                        <video
                          src={img}
                          controls
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <img
                          src={img}
                          alt={`${link.title} - ${idx + 1}`}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            <CarouselPrevious className="left-2 opacity-0 group-hover:opacity-100 transition-opacity" />
            <CarouselNext className="right-2 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Carousel>
        </div>
      ) : displayImage && !imgError ? (
        <div className="mb-6 rounded-2xl overflow-hidden shadow-sm border border-border/60 bg-muted/20 relative group">
          <div className="aspect-video w-full flex items-center justify-center bg-black/5 dark:bg-white/5 overflow-hidden">
            <img
              src={displayImage}
              alt={link.title || 'Cover'}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />

            {(link.platform === 'YouTube' || link.url?.includes('youtu')) && (
              <div
                className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors cursor-pointer"
                onClick={() => link.url && window.open(link.url, '_blank')}
              >
                <div className="w-14 h-14 rounded-full bg-white/95 shadow-xl flex items-center justify-center text-red-600 transition-transform duration-300 group-hover:scale-110">
                  <PlayCircle size={32} fill="currentColor" className="text-white ml-0.5" />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mb-6 rounded-2xl overflow-hidden shadow-sm border border-border/60 aspect-video">
          <ThumbnailFallback platform={displayPlatform} url={link.url} size="lg" />
        </div>
      )}

      {/* 5. 설명 & 본문 카드 */}
      <div className="bg-card rounded-2xl border border-border p-5 shadow-xs mb-4">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Description & Notes
          </span>
        </div>

        <div className={cn("relative", !isExpanded && link.description && link.description.length > 250 && "max-h-[180px] overflow-hidden")}>
          <p className="text-sm md:text-base leading-relaxed text-foreground/90 whitespace-pre-wrap">
            {link.description || t('link_no_description')}
          </p>

          {!isExpanded && link.description && link.description.length > 250 && (
            <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-card to-transparent flex items-end justify-center pb-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsExpanded(true)}
                className="rounded-full text-xs h-7 px-3 bg-card/90 backdrop-blur-sm shadow-xs border-border"
              >
                {t('link_read_more')}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 6. 원문 소스 & 링크 복사 카드 */}
      {link.url && (
        <div className="bg-card rounded-2xl border border-border p-4 mb-8 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-muted/80 flex items-center justify-center shrink-0 border border-border">
              <Globe size={15} className="text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">{hostname}</p>
              <p className="text-[11px] text-muted-foreground truncate">{link.url}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyUrl}
            className="h-8 px-2.5 rounded-lg shrink-0 text-xs gap-1 hover:bg-muted"
          >
            {copied ? (
              <>
                <Check size={12} className="text-green-600" />
                <span className="text-green-600 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy</span>
              </>
            )}
          </Button>
        </div>
      )}

      {/* 7. 하단 플로팅 액션 바 */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1.5 rounded-full bg-background/90 backdrop-blur-xl border border-border/80 shadow-xl z-50">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground"
          title={t('link_share')}
          onClick={handleShare}
        >
          <Share2 size={17} />
        </Button>

        <Button
          variant="default"
          size="sm"
          className="rounded-full px-5 h-10 font-semibold shadow-sm bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
          onClick={() => link.url && window.open(ensureProtocol(link.url), '_blank')}
          disabled={!link.url}
        >
          <span>{t('link_visit_site')}</span>
          <ExternalLink size={14} />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground"
              title={t('link_more_options')}
            >
              <MoreVertical size={17} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 rounded-xl shadow-lg border-border">
            <DropdownMenuItem onClick={onEditCategory} className="cursor-pointer py-2 text-xs font-medium">
              <Edit3 size={15} className="mr-2 text-muted-foreground" /> {t('link_edit_category')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onDelete}
              disabled={isDeleting}
              className="text-destructive focus:text-destructive cursor-pointer py-2 text-xs font-medium"
            >
              {isDeleting ? <Loader2 size={15} className="animate-spin mr-2" /> : <Trash2 size={15} className="mr-2" />}
              {t('delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
