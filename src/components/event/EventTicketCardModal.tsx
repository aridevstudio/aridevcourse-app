import { useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Copy, Download, ExternalLink, FileDown, MapPin, QrCode, X } from "lucide-react";
import { isSafeDisplayUrl } from "../../lib/belajarApi";
import {
  downloadEventTicketCardPdf,
  downloadEventTicketCardPng,
  renderEventTicketCardToCanvas,
  type EventTicketItem,
} from "../../lib/eventTicketApi";
import { CanvasPreviewSkeleton } from "../shared/Skeleton";

interface EventTicketCardModalProps {
  ticket: EventTicketItem;
  offlineCheckInNote?: string;
  googleMapsUrl?: string;
  onClose: () => void;
}

export function EventTicketCardModal({
  ticket,
  offlineCheckInNote,
  googleMapsUrl,
  onClose,
}: EventTicketCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);
  const [downloading, setDownloading] = useState<"png" | "pdf" | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setRendering(true);
    const canvas = canvasRef.current;
    if (!canvas) {
      setRendering(false);
      return;
    }
    renderEventTicketCardToCanvas(canvas, ticket, offlineCheckInNote)
      .catch(() => {
        // Fallback handled gracefully by canvas state
      })
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [ticket, offlineCheckInNote]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleDownload(type: "png" | "pdf") {
    setDownloading(type);
    try {
      if (type === "png") {
        await downloadEventTicketCardPng(ticket, offlineCheckInNote);
      } else {
        await downloadEventTicketCardPdf(ticket, offlineCheckInNote);
      }
    } finally {
      setDownloading(null);
    }
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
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
      aria-label="Kartu Peserta Digital"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-brand-700" aria-hidden="true" />
              <h2 className="truncate text-base font-bold text-slate-900">
                Kartu Peserta Digital (Registrasi Ulang)
              </h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="truncate font-medium text-slate-800">{ticket.eventTitle}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono font-bold text-brand-800">{ticket.ticketCode}</span>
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
                    <span>Salin Kode</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={rendering || downloading !== null}
              onClick={() => void handleDownload("png")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{downloading === "png" ? "Menyiapkan..." : "Unduh PNG"}</span>
            </button>
            <button
              type="button"
              disabled={rendering || downloading !== null}
              onClick={() => void handleDownload("pdf")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{downloading === "pdf" ? "Membuat PDF..." : "Unduh PDF"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup kartu peserta"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-slate-100 p-4 sm:p-6">
          {ticket.checkedInAt && (
            <div className="mb-4 flex w-full max-w-3xl items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                Anda sudah melakukan registrasi ulang / check-in pada{" "}
                {new Date(ticket.checkedInAt).toLocaleString("id-ID")}.
              </span>
            </div>
          )}

          {rendering && <CanvasPreviewSkeleton variant="ticket" />}
          <canvas
            ref={canvasRef}
            className={`${
              rendering ? "hidden" : "block"
            } h-auto max-h-[65vh] w-full max-w-3xl rounded-xl border border-slate-300 bg-white object-contain shadow-lg`}
          />

          <div className="mt-3 flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Tunjukkan QR Code atau kode tiket <strong className="font-mono text-slate-900">{ticket.ticketCode}</strong> kepada panitia saat registrasi ulang di lokasi acara.
            </p>
            {googleMapsUrl && isSafeDisplayUrl(googleMapsUrl) && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3.5 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-50"
              >
                <MapPin className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                <span>Buka Google Maps Lokasi</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
