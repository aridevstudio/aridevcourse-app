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

// Gentle safe corner positions so watermark never obscures central video focus
const WATERMARK_POSITIONS = [
  "top-6 left-5",
  "top-6 right-5 text-right",
  "bottom-16 left-5",
  "bottom-16 right-5 text-right",
  "top-1/2 left-6 -translate-y-1/2",
  "top-1/2 right-6 -translate-y-1/2 text-right",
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
              className="pointer-events-auto absolute top-0 right-0 left-0 z-10 h-14 cursor-default bg-transparent"
            />

            {/* Bottom-right logo shield blocks 'Watch on YouTube' while leaving Fullscreen button clickable */}
            {embed.provider === "youtube" && (
              <div
                aria-hidden="true"
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  showNotice("Video ini terkunci hanya untuk akun terdaftar.");
                }}
                className="pointer-events-auto absolute right-11 bottom-0 z-10 h-12 w-28 cursor-default bg-transparent"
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
            className="h-full w-full bg-black"
          />
        )}

        {/* Dynamic personal watermark overlay */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 max-w-[65%] transition-all duration-1000 ease-in-out ${WATERMARK_POSITIONS[posIndex]}`}
        >
          <p className="truncate font-mono text-[11px] font-semibold tracking-wide text-white/30 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-xs">
            {watermarkLabel}
          </p>
        </div>

        {/* Transient protection notice */}
        {shieldNotice && (
          <div
            role="status"
            className="pointer-events-none absolute top-4 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-slate-950/90 px-3.5 py-2 text-xs font-medium text-emerald-200 shadow-lg"
          >
            {shieldNotice}
          </div>
        )}
      </div>

      {/* Subtle protection bar beneath video */}
      <div className="flex items-center justify-between gap-2 bg-slate-950 px-4 py-1.5 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 truncate">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="truncate">
            Video privat terproteksi khusus akun{" "}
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
