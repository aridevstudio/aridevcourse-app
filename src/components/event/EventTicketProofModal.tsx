import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Check, Copy, CreditCard, FileUp, X } from "lucide-react";
import {
  fetchBelajarPaymentInfo,
  isSafeDisplayUrl,
  type BelajarPaymentInfo,
} from "../../lib/belajarApi";
import {
  uploadEventTicketProof,
  type EventTicketItem,
} from "../../lib/eventTicketApi";
import { formatRupiah } from "../../lib/utils";

interface EventTicketProofModalProps {
  ticket: EventTicketItem;
  onSuccess: (updated: EventTicketItem, message: string) => void;
  onClose: () => void;
}

export function EventTicketProofModal({
  ticket,
  onSuccess,
  onClose,
}: EventTicketProofModalProps) {
  const [paymentInfo, setPaymentInfo] = useState<BelajarPaymentInfo | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [studentName, setStudentName] = useState(ticket.studentName);
  const [studentPhone, setStudentPhone] = useState(ticket.studentPhone);
  const [paymentMethod, setPaymentMethod] = useState(ticket.paymentMethod || "Transfer Bank");
  const [senderName, setSenderName] = useState(ticket.senderName || ticket.studentName);
  const [senderBank, setSenderBank] = useState(ticket.senderBank || "");
  const [transferDate, setTransferDate] = useState(
    ticket.transferDate || new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState(ticket.notes || "");
  const [fileName, setFileName] = useState("");
  const [fileDataUrl, setFileDataUrl] = useState("");
  const [fileMime, setFileMime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchBelajarPaymentInfo()
      .then((res) => setPaymentInfo(res.item))
      .catch(() => {
        // Fallback silently
      });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleCopy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      // Ignore clipboard error
    }
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
    if (!allowed.has(file.type)) {
      setError("Format berkas harus JPG, PNG, WebP, atau PDF.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran berkas maksimal 5 MB.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFileDataUrl(reader.result);
        setFileName(file.name);
        setFileMime(file.type);
      }
    };
    reader.onerror = () => {
      setError("Gagal membaca berkas yang dipilih.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fileDataUrl) {
      setError("Silakan pilih berkas bukti pembayaran (JPG, PNG, WebP, atau PDF).");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await uploadEventTicketProof(ticket.id, {
        studentName,
        studentPhone,
        paymentMethod,
        senderName,
        senderBank,
        transferDate,
        notes,
        fileName,
        dataUrl: fileDataUrl,
      });
      onSuccess(res.ticket, res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pembayaran Tiket Event"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Upload Bukti Pembayaran Tiket
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Kode Tiket{" "}
              <span className="font-mono font-bold text-slate-900">{ticket.ticketCode}</span>{" "}
              · <strong className="font-mono text-brand-800">{formatRupiah(ticket.amount)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pembayaran tiket"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Payment Destination Info */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <CreditCard className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>Rekening / QRIS Resmi ARIDEV STUDIO</span>
          </div>
          <p className="mt-1 leading-relaxed text-slate-600">
            {paymentInfo?.instructions ||
              "Transfer sesuai nominal tiket di atas, lalu unggah bukti transfer agar admin mengonfirmasi tiket Anda."}
          </p>

          {paymentInfo && paymentInfo.accounts.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {paymentInfo.accounts.map((acc, idx) => {
                const key = `${acc.bankName}-${acc.accountNumber}-${idx}`;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-700">{acc.bankName}</p>
                      <p className="truncate font-mono text-xs font-bold text-slate-900 tabular-nums">
                        {acc.accountNumber}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        a.n. {acc.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(acc.accountNumber, key)}
                      aria-label={`Salin nomor ${acc.bankName}`}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    >
                      {copiedKey === key ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {paymentInfo?.qrisImageUrl && isSafeDisplayUrl(paymentInfo.qrisImageUrl) && (
            <div className="mt-3">
              <p className="mb-1.5 font-semibold text-slate-700">QRIS Resmi</p>
              <img
                src={paymentInfo.qrisImageUrl}
                alt="QRIS pembayaran resmi"
                referrerPolicy="no-referrer"
                className="h-36 w-36 rounded-lg border border-slate-200 bg-white object-contain p-1.5"
              />
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Peserta (Sesuai Kartu/Sertifikat) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                No. WhatsApp Aktif *
              </label>
              <input
                type="tel"
                required
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Metode Pembayaran
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="QRIS">QRIS</option>
                <option value="E-Wallet">E-Wallet</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tanggal Transfer
              </label>
              <input
                type="date"
                required
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Pengirim *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Nama di rekening / e-wallet"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Bank / E-Wallet Asal
              </label>
              <input
                type="text"
                value={senderBank}
                onChange={(e) => setSenderBank(e.target.value)}
                placeholder="BCA / BRI / GoPay / Dana"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Bukti Transfer (JPG, PNG, WebP, PDF · maks. 5 MB) *
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileSelect}
              className="block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-800"
            />
            {fileDataUrl && (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <p className="truncate text-[11px] font-medium text-slate-700">
                  Berkas dipilih: {fileName}
                </p>
                {fileMime.startsWith("image/") && (
                  <img
                    src={fileDataUrl}
                    alt="Pratinjau bukti transfer"
                    className="mt-2 max-h-36 w-auto rounded-lg border border-slate-200 bg-white object-contain"
                  />
                )}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Transfer a.n. keluarga atau keperluan khusus peserta"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? "Mengunggah..." : "Kirim Bukti Pembayaran"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
