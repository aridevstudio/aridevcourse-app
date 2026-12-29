import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { fetchAuthorizedProofBlob } from "../../lib/belajarApi";
import { CanvasPreviewSkeleton } from "../shared/Skeleton";

interface ProofPreviewModalProps {
  url: string;
  token: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function ProofPreviewModal({
  url,
  token,
  title,
  subtitle,
  onClose,
}: ProofPreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [mime, setMime] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    fetchAuthorizedProofBlob(url, token)
      .then((res) => {
        createdUrl = res.objectUrl;
        if (!active) {
          URL.revokeObjectURL(res.objectUrl);
          return;
        }
        setObjectUrl(res.objectUrl);
        setMime(res.mime);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat bukti pembayaran.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [url, token]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {objectUrl && (
              <a
                href={objectUrl}
                download={title.replace(/[^\w.-]+/g, "_")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Unduh</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
          {loading ? (
            <CanvasPreviewSkeleton variant="proof" />
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          ) : objectUrl && mime === "application/pdf" ? (
            <iframe
              src={objectUrl}
              title={title}
              className="h-[68vh] w-full rounded-lg border border-slate-200 bg-white"
            />
          ) : objectUrl ? (
            <img
              src={objectUrl}
              alt={title}
              className="max-h-[68vh] w-auto rounded-lg border border-slate-200 bg-white object-contain"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
