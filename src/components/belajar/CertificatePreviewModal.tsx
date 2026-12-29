import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, FileDown, Star, X } from "lucide-react";
import {
  DEFAULT_CERTIFICATE_TEMPLATE,
  downloadCertificatePdf,
  downloadCertificatePng,
  fetchCertificateTemplate,
  renderCertificateToCanvas,
  type CertificateRenderData,
  type CertificateTemplateConfig,
} from "../../lib/certificateApi";

interface CertificatePreviewModalProps {
  data: CertificateRenderData;
  templateOverride?: CertificateTemplateConfig;
  onClose: () => void;
  onOpenReview?: () => void;
  hasReviewed?: boolean;
}

export function CertificatePreviewModal({
  data,
  templateOverride,
  onClose,
  onOpenReview,
  hasReviewed,
}: CertificatePreviewModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [template, setTemplate] = useState<CertificateTemplateConfig>(
    templateOverride ?? DEFAULT_CERTIFICATE_TEMPLATE
  );
  const [loading, setLoading] = useState(!templateOverride);
  const [downloading, setDownloading] = useState<"pdf" | "png" | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (templateOverride) {
      setTemplate(templateOverride);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchCertificateTemplate()
      .then((tpl) => {
        if (active) setTemplate(tpl);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [templateOverride]);

  useEffect(() => {
    if (loading || !canvasRef.current) return;
    void renderCertificateToCanvas(canvasRef.current, template, data);
  }, [loading, template, data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleDownload(type: "pdf" | "png") {
    setDownloading(type);
    try {
      if (type === "pdf") {
        await downloadCertificatePdf(template, data);
      } else {
        await downloadCertificatePng(template, data);
      }
    } finally {
      setDownloading(null);
    }
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(data.certificateCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau sertifikat"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-900">
              Sertifikat Kelulusan
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="truncate">{data.courseTitle}</span>
              <span className="font-mono font-bold text-brand-800">
                {data.certificateCode}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Salin Nomor</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenReview && (
              <button
                type="button"
                onClick={onOpenReview}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                <span>{hasReviewed ? "Ubah Ulasan" : "Beri Ulasan Kelas"}</span>
              </button>
            )}
            <button
              type="button"
              disabled={loading || downloading !== null}
              onClick={() => void handleDownload("png")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{downloading === "png" ? "Menyiapkan..." : "Unduh PNG"}</span>
            </button>
            <button
              type="button"
              disabled={loading || downloading !== null}
              onClick={() => void handleDownload("pdf")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{downloading === "pdf" ? "Membuat PDF..." : "Unduh PDF (A4)"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup sertifikat"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4 sm:p-6">
          {loading ? (
            <div className="py-20 text-sm text-slate-500">
              Menyiapkan sertifikat dengan blanko terbaru...
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="h-auto max-h-[68vh] w-full max-w-full rounded-lg border border-slate-300 bg-white shadow-lg object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}
