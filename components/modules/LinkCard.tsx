import React, { memo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2, Circle, Check } from 'lucide-react';
import PlatformIcon from '../common/PlatformIcon';
import ThumbnailFallback from '../common/ThumbnailFallback';
import { formatDate, cn } from '@/lib/utils';
import { SharedLink } from '@/types/db';
import { MouseEvent } from 'react';
import { motion, Variants } from 'framer-motion';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTranslation } from 'next-i18next';

interface LinkCardProps {
  link: SharedLink;
  delay?: number;
  onToggleRead?: (id: number, currentStatus: boolean) => void;
  viewMode?: 'grid' | 'list';
  selectionMode?: boolean;
  isSelected?: boolean;
  onSelectToggle?: (id: number) => void;
}

const LinkCard = memo(({ link, delay = 0, onToggleRead, viewMode = 'grid', selectionMode = false, isSelected = false, onSelectToggle }: LinkCardProps) => {
  const { t } = useTranslation('common');
  const [imgError, setImgError] = useState(false);
  const { id, title, url, created_at, platform, category, is_read, image_url } = link;
  const displayPlatform = platform || 'Website';
  const displayCategory = category || t('etc');

  const getSmartTitle = () => {
    if (title && !['Shared Link', 'Untitled Link', 'Untitled'].includes(title)) return title;
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return 'Untitled';
    }
  };

  const handleToggle = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (selectionMode) {
      onSelectToggle?.(id);
      return;
    }
    if (onToggleRead) onToggleRead(id, is_read);
  };

  const handleCardClick = (e: MouseEvent) => {
    if (selectionMode) {
      e.preventDefault();
      onSelectToggle?.(id);
    }
  };

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2, delay: delay * 0.03 } },
  };

  // LIST VIEW
  if (viewMode === 'list') {
    return (
      <motion.div variants={cardVariants} initial="hidden" animate="visible">
        <Link href={`/link/${id}`} onClick={handleCardClick} className="block group active:scale-[0.98] transition-transform duration-100">
          <div className={cn(
            "flex items-center gap-3 p-2.5 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-muted/40 transition-all shadow-xs",
            is_read && !selectionMode && "opacity-50",
            selectionMode && isSelected && "border-primary ring-2 ring-primary/30 bg-primary/5"
          )}>
            {/* Read Toggle Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleToggle}
                  className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground shrink-0"
                >
                  {is_read ? <CheckCircle2 size={16} className="text-primary" /> : <Circle size={16} />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>{is_read ? t('mark_as_unread') : t('mark_as_read')}</p>
              </TooltipContent>
            </Tooltip>

            {/* Mini Thumbnail */}
            <div className="relative h-12 w-16 rounded-lg bg-muted overflow-hidden shrink-0 border border-border">
              {image_url ? (
                <Image src={image_url} alt="" fill unoptimized className="object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <PlatformIcon platform={displayPlatform} size={18} className="text-muted-foreground/40" />
                </div>
              )}
            </div>

            {/* Title & Metadata */}
            <div className="flex-1 min-w-0 pr-1">
              <p className="text-xs sm:text-sm font-semibold text-foreground truncate leading-tight">
                {getSmartTitle()}
              </p>
              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-muted-foreground">
                <span className="font-medium text-foreground/80">{displayPlatform}</span>
                <span>·</span>
                <span>{formatDate(created_at)}</span>
              </div>
            </div>

            {/* Category Badge */}
            <Badge variant="secondary" className="text-[10px] h-5 rounded-md px-2 font-medium shrink-0">
              {displayCategory}
            </Badge>
          </div>
        </Link>
      </motion.div>
    );
  }

  // GRID VIEW
  return (
    <motion.div variants={cardVariants} initial="hidden" animate="visible" className="h-full">
      <Link href={`/link/${id}`} onClick={handleCardClick} className="block h-full group active:scale-[0.98] transition-transform duration-100">
        <Card className={cn(
          "h-full flex flex-col overflow-hidden border border-border hover:border-primary/40 transition-all rounded-xl shadow-xs hover:shadow-sm",
          is_read && !selectionMode && "opacity-50",
          selectionMode && isSelected && "border-primary ring-2 ring-primary/30"
        )}>
          <div className="relative aspect-[16/9] bg-muted border-b border-border/40">
            {selectionMode && (
              <div className={cn(
                "absolute top-2 left-2 z-10 h-6 w-6 rounded-md border flex items-center justify-center transition-colors",
                isSelected ? "bg-primary border-primary text-primary-foreground" : "bg-background/85 border-border text-transparent"
              )}>
                <Check size={14} />
              </div>
            )}
            {image_url && !imgError ? (
              <Image
                src={image_url}
                alt=""
                fill
                unoptimized
                onError={() => setImgError(true)}
                className="object-cover"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />
            ) : (
              <ThumbnailFallback platform={displayPlatform} url={url} size="sm" />
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleToggle}
                  className="absolute top-2 right-2 h-8 w-8 rounded-md bg-background/80 backdrop-blur text-muted-foreground hover:text-foreground active:scale-90 transition-all"
                >
                  {is_read ? <CheckCircle2 size={14} className="text-primary" /> : <Circle size={14} />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>{is_read ? t('mark_as_unread') : t('mark_as_read')}</p>
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="p-3 flex flex-col gap-1.5 flex-grow">
            <div className="flex items-center gap-1.5">
              <Badge variant="secondary" className="text-[9px] h-4 rounded px-1 font-medium">{displayCategory}</Badge>
              <span className="text-[10px] text-muted-foreground">{formatDate(created_at)}</span>
            </div>
            <h3 className="text-sm font-medium line-clamp-2 leading-snug">{getSmartTitle()}</h3>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}, (prev, next) => {
  return (
    prev.link.id === next.link.id &&
    prev.link.is_read === next.link.is_read &&
    prev.link.title === next.link.title &&
    prev.link.image_url === next.link.image_url &&
    prev.viewMode === next.viewMode &&
    prev.selectionMode === next.selectionMode &&
    prev.isSelected === next.isSelected
  );
});

LinkCard.displayName = 'LinkCard';

export default LinkCard;
