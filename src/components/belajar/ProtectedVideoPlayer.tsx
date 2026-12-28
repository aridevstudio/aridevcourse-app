import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

type VideoEmbed =
  | { kind: "iframe"; provider: "youtube" | "vimeo"; src: string }
  | { kind: "video"; provider: "direct"; src: string };

interface ProtectedVideoPlayerProps {
  lessonId: string;
  title: string;
  embed: VideoEmbed;
  watermarkName?: string;
  watermarkEmail?: string;
}

// Gentle safe corner positions so watermark never obscures central video focus or mobile controls
const WATERMARK_POSITIONS = [
  "top-3 left-3 sm:top-6 sm:left-5",
  "top-3 right-3 text-right sm:top-6 sm:right-5",
  "bottom-12 left-3 sm:bottom-16 sm:left-5",
  "bottom-12 right-3 text-right sm:bottom-16 sm:right-5",
  "top-1/2 left-3 -translate-y-1/2 sm:left-6",
  "top-1/2 right-3 -translate-y-1/2 text-right sm:right-6",
] as const;

export function ProtectedVideoPlayer({
  lessonId,
  title,
  embed,
  watermarkName,
  watermarkEmail,
}: ProtectedVideoPlayerProps) {
  const [posIndex, setPosIndex] = useState(0);
  const [shieldNotice, setShieldNotice] = useState<string | null>(null);

  // Move personal watermark softly every 12 seconds to deter screen recording & leak sharing
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPosIndex((prev) => (prev + 1) % WATERMARK_POSITIONS.length);
    }, 12_000);
    return () => window.clearInterval(timer);
  }, [lessonId]);

  const showNotice = (msg: string) => {
    setShieldNotice(msg);
    window.setTimeout(() => {
      setShieldNotice((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const watermarkLabel =
    watermarkEmail || watermarkName
      ? `${watermarkName ? `${watermarkName} · ` : ""}${watermarkEmail ?? ""}`
      : "ARIDEV LMS · Konten Privat";

  return (
    <div
      className="relative w-full select-none bg-black"
      onContextMenu={(e) => {
        e.preventDefault();
        showNotice("Video dilindungi dan tidak dapat dibagikan atau diunduh.");
      }}
      onDragStart={(e) => e.preventDefault()}
      onCopy={(e) => {
        e.preventDefault();
        showNotice("Tautan video privat tidak dapat disalin.");
      }}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        {embed.kind === "iframe" ? (
          <>
            <iframe
              key={lessonId}
              src={embed.src}
              title={title}
              className="h-full w-full border-0"
              referrerPolicy="strict-origin-when-cross-origin"
              // Strictly omit allow-popups & allow-top-navigation so users cannot jump out to YouTube/Vimeo to copy/share the URL
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />

            {/* Top transparent shield blocks YouTube/Vimeo title, Share, and Watch Later buttons */}
            <div
              aria-hidden="true"
              onContextMenu={(e) => {
                e.preventDefault();
                showNotice("Tombol bagikan dinonaktifkan pada video kelas privat.");
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                showNotice("Tautan video ini hanya untuk pemutaran di dalam LMS.");
              }}
              className="pointer-events-auto absolute top-0 right-0 left-0 z-10 h-10 cursor-default bg-transparent sm:h-12 md:h-14"
            />

            {/* Bottom-right logo shield blocks 'Watch on YouTube' while leaving Fullscreen & Playbar clickable on mobile/tablet */}
            {embed.provider === "youtube" && (
              <div
                aria-hidden="true"
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  showNotice("Video ini terkunci hanya untuk akun terdaftar.");
                }}
                className="pointer-events-auto absolute right-9 bottom-0 z-10 h-9 w-20 cursor-default bg-transparent sm:right-11 sm:h-11 sm:w-28"
              />
            )}
          </>
        ) : (
          <video
            key={lessonId}
            src={embed.src}
            controls
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            disableRemotePlayback
            playsInline
            onContextMenu={(e) => {
              e.preventDefault();
              showNotice("Video dilindungi dan tidak dapat diunduh.");
            }}
            className="h-full w-full bg-black object-contain"
          />
        )}

        {/* Dynamic personal watermark overlay */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 max-w-[75%] transition-all duration-1000 ease-in-out sm:max-w-[65%] ${WATERMARK_POSITIONS[posIndex]}`}
        >
          <p className="truncate font-mono text-[10px] font-semibold tracking-wide text-white/30 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-xs">
            {watermarkLabel}
          </p>
        </div>

        {/* Transient protection notice */}
        {shieldNotice && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-1/2 z-30 max-w-[90%] -translate-x-1/2 rounded-lg bg-slate-950/95 px-3 py-1.5 text-center text-[11px] font-medium text-emerald-200 shadow-lg sm:top-4 sm:px-3.5 sm:py-2 sm:text-xs"
          >
            {shieldNotice}
          </div>
        )}
      </div>

      {/* Subtle protection bar beneath video */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-slate-950 px-3 py-2 text-[10px] text-slate-400 sm:flex-nowrap sm:px-4 sm:py-1.5 sm:text-[11px]">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="truncate">
            Video privat akun{" "}
            <strong className="font-medium text-slate-200">
              {watermarkEmail || watermarkName || "terdaftar"}
            </strong>
          </span>
        </span>
        <span className="hidden shrink-0 text-slate-500 sm:inline">
          Dilarang membagikan tautan / merekam ulang
        </span>
      </div>
    </div>
  );
}
