import { cn } from '@/lib/utils';

interface RefineLogoProps {
  size?: number;
  className?: string;
  showIcon?: boolean;
}

export default function RefineLogo({ size = 24, className = "", showIcon = true }: RefineLogoProps) {
  const iconBoxSize = size * 1.2;
  const iconSize = size * 0.65;
  const fontSize = size * 0.65;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {showIcon && (
        <div
          className="rounded-lg bg-gradient-to-br from-primary to-primary/75 flex items-center justify-center shadow-xs"
          style={{ width: iconBoxSize, height: iconBoxSize }}
        >
          <svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="text-primary-foreground"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M6.5 3C5.39543 3 4.5 3.89543 4.5 5V20.25C4.5 20.847 5.16655 21.2016 5.6626 20.8693L12 16.625L18.3374 20.8693C18.8334 21.2016 19.5 20.847 19.5 20.25V5C19.5 3.89543 18.6046 3 17.5 3H6.5ZM12 6.2L13.15 9.15L16.1 10.3L13.15 11.45L12 14.4L10.85 11.45L7.9 10.3L10.85 9.15L12 6.2Z"
              fill="currentColor"
            />
          </svg>
        </div>
      )}
      <span
        style={{ fontSize: `${fontSize}px` }}
        className="font-semibold tracking-tight text-foreground"
      >
        refine
      </span>
    </div>
  );
}
