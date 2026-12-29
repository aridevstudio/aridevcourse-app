import { useEffect, useRef, useState } from "react";
import { BookOpen, Calendar, FileText } from "lucide-react";
import { Skeleton } from "./Skeleton";

interface ArtworkThumbnailProps {
  src?: string;
  webSrc?: string;
  alt: string;
  kicker: string;
  title: string;
  variant?: "course" | "event" | "article";
  accent?: string;
  aspectClass?: string;
  priority?: boolean;
  fit?: "cover" | "contain";
  objectPosition?: string;
}

export function ArtworkThumbnail({
  src,
  webSrc,
  alt,
  kicker,
  title,
  variant = "course",
  accent = "blue",
  aspectClass = "aspect-[4/3]",
  priority = false,
  fit = "cover",
  objectPosition = "object-center",
}: ArtworkThumbnailProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(Boolean(imgRef.current?.complete && imgRef.current.naturalWidth > 0));
  }, [src, webSrc]);

  const showImage = Boolean(src) && !hasError;

  const paletteClasses =
    accent === "sky"
      ? "bg-brand-950 text-brand-400 border-brand-500/20"
      : accent === "indigo"
      ? "bg-slate-900 text-emerald-400 border-emerald-500/20"
      : accent === "navy"
      ? "bg-brand-950 text-brand-300 border-brand-400/20"
      : "bg-brand-950 text-brand-400 border-brand-500/20";

  const Icon =
    variant === "event"
      ? Calendar
      : variant === "article"
      ? FileText
      : BookOpen;

  return (
    <div
      className={`relative w-full overflow-hidden bg-slate-100 ${aspectClass}`}
    >
      {showImage ? (
        <>
          {!isLoaded && (
            <Skeleton className="pointer-events-none absolute inset-0 h-full w-full rounded-none" />
          )}
          <picture>
            {webSrc && <source srcSet={webSrc} type="image/jpeg" />}
            <img
              ref={imgRef}
              src={src}
              alt={alt}
              referrerPolicy="no-referrer"
              loading={priority ? "eager" : "lazy"}
              onLoad={() => setIsLoaded(true)}
              onError={() => {
                setHasError(true);
                setIsLoaded(true);
              }}
              className={`h-full w-full transition-all duration-300 group-hover:scale-[1.02] ${
                isLoaded ? "opacity-100" : "opacity-0"
              } ${
                fit === "contain"
                  ? "object-contain p-1.5"
                  : `object-cover ${objectPosition}`
              }`}
            />
          </picture>
        </>
      ) : (
        <div
          role="img"
          aria-label={alt}
          className={`relative flex h-full w-full flex-col justify-between p-6 ${paletteClasses}`}
        >
          {/* Architectural grid pattern */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={`grid-${variant}-${accent}`}
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 28 0 L 0 0 0 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.75"
                />
              </pattern>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`url(#grid-${variant}-${accent})`}
            />
          </svg>

          {/* Subtle geometric accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 h-44 w-44 rounded-full border border-current opacity-15"
          />

          <div className="relative z-10 flex items-center justify-between">
            <span className="font-mono text-xs font-medium tracking-wide text-slate-300">
              {kicker}
            </span>
            <Icon className="h-4 w-4 opacity-80" aria-hidden="true" />
          </div>

          <div className="relative z-10 space-y-1.5">
            <p className="line-clamp-2 text-lg font-semibold leading-snug text-white">
              {title}
            </p>
            <p className="text-xs text-slate-400">ARIDEV STUDIO CREATIVE</p>
          </div>
        </div>
      )}
    </div>
  );
}
