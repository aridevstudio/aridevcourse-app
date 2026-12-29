import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { GalleryCategory } from "../../data/gallery";
import {
  adminCreate,
  adminDelete,
  adminList,
  adminUpdate,
  type DocumentationRecord,
} from "../../lib/api";
import { AdminMediaGridSkeleton } from "../shared/Skeleton";
import { ImageUploadField } from "./ImageUploadField";

interface DocumentationManagerProps {
  token: string;
  onDataChange: () => void;
}

const CATEGORIES: GalleryCategory[] = [
  "Portofolio Seminar UI/UX",
  "Kelas Tatap Muka",
  "Workshop & Seminar",
  "Mentoring",
  "Karya & Kolaborasi",
];

const EMPTY_DOC = {
  title: "",
  category: "Workshop & Seminar" as GalleryCategory,
  location: "Sukabumi",
  dateLabel: "",
  caption: "",
  image: "",
  webSrc: "",
  orientation: "landscape" as "landscape" | "portrait",
  alt: "",
  isFeatured: false,
  sortOrder: 0,
};

export function DocumentationManager({
  token,
  onDataChange,
}: DocumentationManagerProps) {
  const [items, setItems] = useState<DocumentationRecord[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<"Semua" | GalleryCategory>(
    "Semua"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_DOC);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminList<DocumentationRecord>("documentation", token);
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat dokumentasi.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_DOC, sortOrder: items.length + 1 });
    setFormOpen(true);
  }

  function openEdit(item: DocumentationRecord) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      location: item.location,
      dateLabel: item.dateLabel,
      caption: item.caption,
      image: item.image,
      webSrc: item.webSrc ?? "",
      orientation: item.orientation ?? "landscape",
      alt: item.alt,
      isFeatured: item.isFeatured,
      sortOrder: item.sortOrder,
    });
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        alt: form.alt.trim() || form.title.trim(),
      };
      if (editingId) {
        await adminUpdate("documentation", editingId, payload, token);
      } else {
        await adminCreate("documentation", payload, token);
      }
      setFormOpen(false);
      await load();
      onDataChange();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan dokumentasi."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminDelete("documentation", id, token);
      setConfirmDeleteId(null);
      await load();
      onDataChange();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus dokumentasi."
      );
    }
  }

  const visible =
    categoryFilter === "Semua"
      ? items
      : items.filter((item) => item.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Dokumentasi &amp; Portofolio
          </h2>
          <p className="text-sm text-slate-600">
            Unggah foto kegiatan, seminar, workshop, dan kelas tatap muka.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Dokumentasi</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-brand-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? "Edit Dokumentasi" : "Tambah Dokumentasi Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ImageUploadField
            label="Foto Dokumentasi *"
            value={form.image}
            onChange={(url) => setForm({ ...form, image: url, webSrc: "" })}
            token={token}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Judul Dokumentasi *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Contoh: Workshop Web Development SMK Sukabumi"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Kategori
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as GalleryCategory,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Orientasi Foto
              </label>
              <select
                value={form.orientation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    orientation: e.target.value as "landscape" | "portrait",
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              >
                <option value="landscape">Landscape (Mendatar)</option>
                <option value="portrait">Portrait (Vertikal)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Lokasi
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Label Tanggal
              </label>
              <input
                type="text"
                value={form.dateLabel}
                onChange={(e) =>
                  setForm({ ...form, dateLabel: e.target.value })
                }
                placeholder="Contoh: 12 Mei 2026"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Deskripsi / Caption
              </label>
              <textarea
                rows={3}
                value={form.caption}
                onChange={(e) => setForm({ ...form, caption: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Alt Text (SEO Gambar)
              </label>
              <input
                type="text"
                value={form.alt}
                onChange={(e) => setForm({ ...form, alt: e.target.value })}
                placeholder="Otomatis mengikuti judul jika kosong"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-5">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm({ ...form, isFeatured: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-brand-700"
                />
                <span>Unggulan</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Urutan:</span>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                  }
                  className="w-20 rounded-lg border border-slate-300 px-2.5 py-1 font-mono text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Dokumentasi"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {(["Semua", ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              categoryFilter === cat
                ? "bg-brand-700 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <AdminMediaGridSkeleton variant="gallery" count={6} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                <img
                  src={item.webSrc || item.image}
                  alt={item.alt}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-[11px] font-semibold text-brand-700">
                  {item.category}
                </p>
                <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {item.location} · {item.dateLabel}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="rounded-lg bg-red-600 px-2 py-1 text-xs font-semibold text-white"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-600"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                      aria-label={`Hapus ${item.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
