import PlatformIcon from '@/components/common/PlatformIcon';
import { cn } from '@/lib/utils';

interface ThumbnailFallbackProps {
  platform?: string | null;
  url?: string;
  size?: 'sm' | 'lg';
  className?: string;
}

export default function ThumbnailFallback({
  platform,
  url,
  size = 'sm',
  className,
}: ThumbnailFallbackProps) {
  const displayPlatform = platform || 'Website';
  let hostname = '';
  if (url) {
    try {
      hostname = new URL(url).hostname.replace(/^www\./, '');
    } catch {
      hostname = '';
    }
  }

  return (
    <div
      className={cn(
        'w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-muted/80 via-muted/40 to-background select-none px-3 text-center',
        className
      )}
    >
      <div
        className={cn(
          'rounded-xl bg-background/80 border border-border/60 shadow-xs flex items-center justify-center',
          size === 'lg' ? 'w-12 h-12' : 'w-9 h-9'
        )}
      >
        <PlatformIcon
          platform={displayPlatform}
          size={size === 'lg' ? 24 : 18}
          className="text-foreground/70"
        />
      </div>
      <span className={cn('font-medium text-muted-foreground/80 truncate max-w-full', size === 'lg' ? 'text-xs' : 'text-[10px]')}>
        {hostname || displayPlatform}
      </span>
    </div>
  );
}
