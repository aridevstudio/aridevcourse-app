import { useState } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  variant?: "navbar" | "drawer" | "banner";
  className?: string;
}

export function PWAInstallButton({
  variant = "navbar",
  className = "",
}: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    bannerDismissed,
    install,
    dismissBanner,
  } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const canShowInstall = isInstallable || isIOS;

  const iosModal = showIOSGuide && (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-xs sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan pasang aplikasi di iPhone atau iPad"
      onClick={() => setShowIOSGuide(false)}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Ikon Aplikasi Tekunara"
              className="h-11 w-11 rounded-xl border border-slate-200"
            />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pasang Tekunara
              </h3>
              <p className="text-xs text-slate-500">
                Untuk iPhone &amp; iPad (Safari)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            aria-label="Tutup panduan"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-sm text-slate-700">
          <li className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
              1
            </span>
            <span>
              Ketuk tombol{" "}
              <strong className="inline-flex items-center gap-1 text-slate-900">
                <Share className="inline h-3.5 w-3.5" aria-hidden="true" />
                Bagikan
              </strong>{" "}
              di bilah bawah Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
              2
            </span>
            <span>
              Gulir ke bawah lalu pilih{" "}
              <strong className="inline-flex items-center gap-1 text-slate-900">
                <PlusSquare className="inline h-3.5 w-3.5" aria-hidden="true" />
                Tambahkan ke Layar Utama
              </strong>
              .
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
              3
            </span>
            <span>
              Ketuk <strong className="text-slate-900">Tambah</strong> untuk
              membuka Tekunara seperti aplikasi native.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={() => setShowIOSGuide(false)}
          className="mt-6 flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
        >
          Mengerti
        </button>
      </div>
    </div>
  );

  if (variant === "banner") {
    if (!canShowInstall || bannerDismissed) {
      return null;
    }

    return (
      <>
        <div
          className={`fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 lg:hidden ${className}`}
        >
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-md">
            <img
              src="/pwa-192x192.png"
              alt="Tekunara"
              className="h-10 w-10 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">
                Aplikasi Tekunara
              </p>
              <p className="truncate text-xs text-slate-500">
                Belajar lebih cepat dari layar utama
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isInstallable) {
                  void install();
                } else {
                  setShowIOSGuide(true);
                }
              }}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Pasang
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Tutup banner pemasangan"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        {iosModal}
      </>
    );
  }

  if (variant === "drawer") {
    if (!canShowInstall) {
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowIOSGuide(true);
            }
          }}
          className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100 ${className}`}
        >
          <Smartphone className="h-4 w-4" aria-hidden="true" />
          <span>{isIOS && !isInstallable ? "Pasang di iPhone / iPad" : "Pasang Aplikasi Tekunara"}</span>
        </button>
        {iosModal}
      </>
    );
  }

  // Navbar variant (compact pill-less button)
  if (!canShowInstall) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowIOSGuide(true);
          }
        }}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 xl:text-sm ${className}`}
      >
        <Download className="h-3.5 w-3.5 xl:h-4 xl:w-4" aria-hidden="true" />
        <span>Pasang App</span>
      </button>
      {iosModal}
    </>
  );
}
