import { useCallback, useEffect, useState } from "react";
import { Mail, MessageCircle, Save, Trash2 } from "lucide-react";
import {
  adminDelete,
  adminList,
  adminPatch,
  type InquiryRecord,
  type InquiryStatus,
} from "../../lib/api";
import { AdminListCardsSkeleton } from "../shared/Skeleton";

interface InquiriesManagerProps {
  token: string;
  onDataChange: () => void;
}

const STATUS_LABELS: Record<InquiryStatus, { label: string; className: string }> = {
  baru: { label: "Baru", className: "bg-amber-100 text-amber-800" },
  diproses: { label: "Diproses", className: "bg-sky-100 text-sky-800" },
  selesai: { label: "Selesai", className: "bg-emerald-100 text-emerald-800" },
};

export function InquiriesManager({ token, onDataChange }: InquiriesManagerProps) {
  const [items, setItems] = useState<InquiryRecord[]>([]);
  const [filter, setFilter] = useState<"semua" | InquiryStatus>("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminList<InquiryRecord>("inquiries", token);
      setItems(res.items);
      const drafts: Record<string, string> = {};
      for (const row of res.items) {
        drafts[row.id] = row.adminNotes ?? "";
      }
      setNotesDraft(drafts);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kotak masuk.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(id: string, status: InquiryStatus) {
    setSavingId(id);
    try {
      await adminPatch("inquiries", id, { status }, token);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui status.");
    } finally {
      setSavingId(null);
    }
  }

  async function saveNotes(id: string) {
    setSavingId(id);
    try {
      await adminPatch("inquiries", id, { adminNotes: notesDraft[id] ?? "" }, token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan catatan.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminDelete("inquiries", id, token);
      setConfirmDeleteId(null);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pesan.");
    }
  }

  const visibleItems =
    filter === "semua" ? items : items.filter((i) => i.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Kotak Masuk Konsultasi
          </h2>
          <p className="text-sm text-slate-600">
            Pesan yang masuk dari formulir halaman Kontak otomatis tersimpan di Firebase Firestore.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
          {(["semua", "baru", "diproses", "selesai"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <AdminListCardsSkeleton rows={3} />
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Belum ada pesan konsultasi pada filter ini.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const digits = item.phone.replace(/[^\d]/g, "");
            const waNumber = digits.startsWith("0")
              ? `62${digits.slice(1)}`
              : digits;
            const meta = STATUS_LABELS[item.status] ?? STATUS_LABELS.baru;

            return (
              <div
                key={item.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {item.fullName}
                      </h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.interest} · {item.format} ·{" "}
                      <span className="font-mono">
                        {new Date(item.createdAt).toLocaleString("id-ID")}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                      <a
                        href={`mailto:${item.email}`}
                        className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.email}</span>
                      </a>
                      {waNumber && (
                        <a
                          href={`https://wa.me/${waNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp ({item.phone})</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <select
                      value={item.status}
                      disabled={savingId === item.id}
                      onChange={(e) =>
                        updateStatus(item.id, e.target.value as InquiryStatus)
                      }
                      aria-label={`Ubah status pesan ${item.fullName}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-brand-700 focus:outline-none"
                    >
                      <option value="baru">Baru</option>
                      <option value="diproses">Diproses</option>
                      <option value="selesai">Selesai</option>
                    </select>
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        aria-label={`Hapus pesan dari ${item.fullName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                  {item.message}
                </p>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Catatan Internal Admin
                    </label>
                    <input
                      type="text"
                      value={notesDraft[item.id] ?? ""}
                      onChange={(e) =>
                        setNotesDraft({ ...notesDraft, [item.id]: e.target.value })
                      }
                      placeholder="Contoh: Sudah dihubungi via WA, dijadwalkan konsultasi Jumat..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-brand-700 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingId === item.id}
                    onClick={() => saveNotes(item.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Simpan Catatan</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
