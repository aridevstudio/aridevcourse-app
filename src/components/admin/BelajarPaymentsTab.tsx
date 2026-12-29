import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  Plus,
  Save,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { ProofPreviewModal } from "../belajar/ProofPreviewModal";
import { AdminTableSkeleton } from "../shared/Skeleton";
import {
  fetchAdminBelajarPayments,
  fetchBelajarPaymentInfo,
  reviewAdminBelajarPayment,
  updateAdminBelajarPaymentInfo,
  type BelajarPaymentAccount,
  type BelajarPaymentInfo,
  type BelajarPaymentItem,
} from "../../lib/belajarApi";
import { formatRupiah } from "../../lib/utils";

type PaymentFilter = "all" | "menunggu_verifikasi" | "menunggu_pembayaran" | "disetujui" | "ditolak";

function formatDateId(iso: string): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function BelajarPaymentsTab({
  token,
  onChanged,
}: {
  token: string;
  onChanged?: () => void;
}) {
  const [payments, setPayments] = useState<BelajarPaymentItem[]>([]);
  const [filter, setFilter] = useState<PaymentFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [previewItem, setPreviewItem] = useState<BelajarPaymentItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<BelajarPaymentItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Payment bank accounts / instructions config
  const [showSettings, setShowSettings] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [qrisImageUrl, setQrisImageUrl] = useState("");
  const [whatsappConfirmNote, setWhatsappConfirmNote] = useState("");
  const [accounts, setAccounts] = useState<BelajarPaymentAccount[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, infoRes] = await Promise.all([
        fetchAdminBelajarPayments(token),
        fetchBelajarPaymentInfo(),
      ]);
      setPayments(payRes.items);
      setInstructions(infoRes.item.instructions);
      setQrisImageUrl(infoRes.item.qrisImageUrl);
      setWhatsappConfirmNote(infoRes.item.whatsappConfirmNote);
      setAccounts(infoRes.item.accounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data pembayaran.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleApprove(item: BelajarPaymentItem) {
    setProcessingId(item.id);
    setError(null);
    try {
      await reviewAdminBelajarPayment(token, item.id, { action: "approve" });
      notify(`Pembayaran ${item.invoiceCode} disetujui & akses kelas aktif.`);
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyetujui pembayaran.");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRejectSubmit(e: FormEvent) {
    e.preventDefault();
    if (!rejectTarget) return;
    setProcessingId(rejectTarget.id);
    setError(null);
    try {
      await reviewAdminBelajarPayment(token, rejectTarget.id, {
        action: "reject",
        rejectionReason: rejectReason.trim(),
      });
      notify(`Pembayaran ${rejectTarget.invoiceCode} ditolak.`);
      setRejectTarget(null);
      setRejectReason("");
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menolak pembayaran.");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      const payload: BelajarPaymentInfo = {
        instructions: instructions.trim(),
        qrisImageUrl: qrisImageUrl.trim(),
        whatsappConfirmNote: whatsappConfirmNote.trim(),
        accounts: accounts
          .map((a) => ({
            bankName: a.bankName.trim(),
            accountNumber: a.accountNumber.trim(),
            accountHolder: a.accountHolder.trim(),
          }))
          .filter((a) => a.bankName && a.accountNumber),
      };
      await updateAdminBelajarPaymentInfo(token, payload);
      notify("Pengaturan rekening pembayaran berhasil disimpan.");
      setShowSettings(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengaturan rekening.");
    } finally {
      setSavingSettings(false);
    }
  }

  const waitingVerifyCount = payments.filter((p) => p.status === "menunggu_verifikasi").length;
  const filtered = filter === "all" ? payments : payments.filter((p) => p.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all" as PaymentFilter, label: `Semua (${payments.length})` },
            { id: "menunggu_verifikasi" as PaymentFilter, label: `Perlu Dicek (${waitingVerifyCount})` },
            { id: "menunggu_pembayaran" as PaymentFilter, label: "Belum Upload" },
            { id: "disetujui" as PaymentFilter, label: "Disetujui" },
            { id: "ditolak" as PaymentFilter, label: "Ditolak" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === f.id
                  ? "bg-brand-700 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          {showSettings ? "Tutup Rekening" : "Atur Rekening & QRIS"}
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {showSettings && (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-4 rounded-2xl border border-brand-200 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Pengaturan Rekening Pembayaran Manual
            </h3>
            <button
              type="button"
              onClick={() => setAccounts((prev) => [...prev, { bankName: "", accountNumber: "", accountHolder: "" }])}
              className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Rekening</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {accounts.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada rekening ditambahkan. Klik &quot;Tambah Rekening&quot; untuk menampilkan rekening resmi di Dashboard Siswa.
              </p>
            ) : (
              accounts.map((acc, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    placeholder="Nama Bank / E-Wallet (mis. BCA)"
                    value={acc.bankName}
                    onChange={(e) =>
                      setAccounts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, bankName: e.target.value } : item
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs sm:col-span-3"
                  />
                  <input
                    type="text"
                    placeholder="Nomor Rekening"
                    value={acc.accountNumber}
                    onChange={(e) =>
                      setAccounts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, accountNumber: e.target.value } : item
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs sm:col-span-4"
                  />
                  <input
                    type="text"
                    placeholder="Atas Nama"
                    value={acc.accountHolder}
                    onChange={(e) =>
                      setAccounts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, accountHolder: e.target.value } : item
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs sm:col-span-4"
                  />
                  <button
                    type="button"
                    onClick={() => setAccounts((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Hapus rekening"
                    className="justify-self-end rounded-lg p-1.5 text-red-600 hover:bg-red-50 sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Instruksi Pembayaran
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                URL Gambar QRIS (Opsional)
              </label>
              <input
                type="text"
                value={qrisImageUrl}
                onChange={(e) => setQrisImageUrl(e.target.value)}
                placeholder="https://... atau /assets/uploads/..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <AdminTableSkeleton columns={5} rows={4} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Siswa &amp; Pengirim</th>
                <th className="px-4 py-3">Kelas &amp; Nominal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data pembayaran pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((pay) => (
                  <tr key={pay.id} className="align-top">
                    <td className="px-4 py-3.5">
                      <p className="font-mono font-bold text-slate-900">{pay.invoiceCode}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatDateId(pay.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{pay.studentName}</p>
                      <p className="text-[11px] text-slate-500">{pay.studentEmail}</p>
                      {pay.senderName && (
                        <p className="mt-1 text-[11px] text-slate-700">
                          Pengirim: <strong>{pay.senderName}</strong>
                          {pay.senderBank ? ` (${pay.senderBank})` : ""} · {pay.paymentMethod}
                        </p>
                      )}
                      {pay.notes && (
                        <p className="mt-0.5 text-[11px] text-slate-500 italic">
                          &ldquo;{pay.notes}&rdquo;
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{pay.courseTitle}</p>
                      <p className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                        {formatRupiah(pay.amount)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-semibold ${
                          pay.status === "disetujui"
                            ? "text-brand-700"
                            : pay.status === "menunggu_verifikasi"
                            ? "text-amber-700"
                            : pay.status === "ditolak"
                            ? "text-red-700"
                            : "text-slate-600"
                        }`}
                      >
                        {pay.status === "disetujui"
                          ? "Disetujui"
                          : pay.status === "menunggu_verifikasi"
                          ? "Perlu Verifikasi"
                          : pay.status === "ditolak"
                          ? "Ditolak"
                          : "Belum Upload"}
                      </span>
                      {pay.rejectionReason && (
                        <p className="mt-1 text-[11px] text-red-700">{pay.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {pay.hasProof && (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(pay)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Bukti</span>
                          </button>
                        )}
                        {pay.status !== "disetujui" && (
                          <button
                            type="button"
                            disabled={processingId === pay.id}
                            onClick={() => void handleApprove(pay)}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Setujui</span>
                          </button>
                        )}
                        {pay.status !== "ditolak" && pay.status !== "disetujui" && (
                          <button
                            type="button"
                            disabled={processingId === pay.id}
                            onClick={() => {
                              setRejectTarget(pay);
                              setRejectReason("");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Tolak</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setRejectTarget(null)}
        >
          <form
            onSubmit={handleRejectSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Tolak Bukti Pembayaran</h3>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  {rejectTarget.invoiceCode} · {rejectTarget.studentName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Alasan Penolakan (akan tampil di Dashboard Siswa)
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Nominal transfer kurang / foto bukti buram."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={processingId === rejectTarget.id}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                Kirim Penolakan
              </button>
            </div>
          </form>
        </div>
      )}

      {previewItem && (
        <ProofPreviewModal
          url={`/api/admin/belajar/payments/${encodeURIComponent(previewItem.id)}/proof`}
          token={token}
          title={`Bukti ${previewItem.invoiceCode}`}
          subtitle={`${previewItem.studentName} · ${previewItem.courseTitle} · ${formatRupiah(previewItem.amount)}`}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </div>
  );
}
