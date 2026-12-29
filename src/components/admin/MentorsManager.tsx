import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { Instructor } from "../../types/article";
import {
  adminCreate,
  adminDelete,
  adminList,
  adminUpdate,
} from "../../lib/api";
import { AdminMediaGridSkeleton } from "../shared/Skeleton";
import { ImageUploadField } from "./ImageUploadField";

interface MentorsManagerProps {
  token: string;
  onDataChange: () => void;
}

type MentorFormState = {
  name: string;
  role: string;
  industryBackground: string;
  experienceLabel: string;
  photo: string;
  photoPosition: string;
  bio: string;
  experienceHighlightsText: string;
  credentialsTitle: string;
  certificationsText: string;
  specialtiesText: string;
  portfolioUrl: string;
  isVerified: boolean;
  sortOrder: number;
};

const EMPTY_MENTOR: MentorFormState = {
  name: "",
  role: "",
  industryBackground: "",
  experienceLabel: "",
  photo: "",
  photoPosition: "object-top",
  bio: "",
  experienceHighlightsText: "",
  credentialsTitle: "Sertifikasi Inti",
  certificationsText: "",
  specialtiesText: "",
  portfolioUrl: "",
  isVerified: true,
  sortOrder: 10,
};

function toLines(arr?: string[]): string {
  return (arr ?? []).join("\n");
}

function fromLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function MentorsManager({ token, onDataChange }: MentorsManagerProps) {
  const [items, setItems] = useState<(Instructor & { sortOrder?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<MentorFormState>(EMPTY_MENTOR);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminList<Instructor & { sortOrder?: number }>(
        "mentors",
        token
      );
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data mentor.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_MENTOR, sortOrder: items.length + 1 });
    setFormOpen(true);
  }

  function openEdit(item: Instructor & { sortOrder?: number }) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      role: item.role,
      industryBackground: item.industryBackground,
      experienceLabel: item.experienceLabel,
      photo: item.photo,
      photoPosition: item.photoPosition ?? "object-top",
      bio: item.bio,
      experienceHighlightsText: toLines(item.experienceHighlights),
      credentialsTitle: item.credentialsTitle ?? "Sertifikasi Inti",
      certificationsText: toLines(item.certifications),
      specialtiesText: toLines(item.specialties),
      portfolioUrl: item.portfolioUrl ?? "",
      isVerified: item.isVerified,
      sortOrder: item.sortOrder ?? 10,
    });
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        role: form.role,
        industryBackground: form.industryBackground,
        experienceLabel: form.experienceLabel,
        photo: form.photo,
        photoPosition: form.photoPosition,
        bio: form.bio,
        experienceHighlights: fromLines(form.experienceHighlightsText),
        credentialsTitle: form.credentialsTitle,
        certifications: fromLines(form.certificationsText),
        specialties: fromLines(form.specialtiesText),
        portfolioUrl: form.portfolioUrl,
        isVerified: form.isVerified,
        sortOrder: form.sortOrder,
      };
      if (editingId) {
        await adminUpdate("mentors", editingId, payload, token);
      } else {
        await adminCreate("mentors", payload, token);
      }
      setFormOpen(false);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan mentor.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminDelete("mentors", id, token);
      setConfirmDeleteId(null);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus mentor.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Mentor &amp; Pengajar</h2>
          <p className="text-sm text-slate-600">
            Kelola profil pengajar yang tampil di halaman beranda, galeri, dan detail kursus.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Mentor</span>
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
              {editingId ? "Edit Mentor" : "Tambah Mentor Baru"}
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
            label="Foto Profil Mentor"
            value={form.photo}
            onChange={(url) => setForm({ ...form, photo: url })}
            token={token}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Peran / Jabatan</label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Bidang Industri</label>
              <input
                type="text"
                value={form.industryBackground}
                onChange={(e) =>
                  setForm({ ...form, industryBackground: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Label Pengalaman</label>
              <input
                type="text"
                value={form.experienceLabel}
                onChange={(e) =>
                  setForm({ ...form, experienceLabel: e.target.value })
                }
                placeholder="Contoh: 5+ Tahun Pengalaman"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Biografi Singkat</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pengalaman Inti (1 baris per poin)
              </label>
              <textarea
                rows={3}
                value={form.experienceHighlightsText}
                onChange={(e) =>
                  setForm({ ...form, experienceHighlightsText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Sertifikasi / Pencapaian (1 baris per poin)
              </label>
              <textarea
                rows={3}
                value={form.certificationsText}
                onChange={(e) =>
                  setForm({ ...form, certificationsText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Keahlian / Fokus (1 baris per poin)
              </label>
              <textarea
                rows={3}
                value={form.specialtiesText}
                onChange={(e) =>
                  setForm({ ...form, specialtiesText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  URL Portofolio (Opsional)
                </label>
                <input
                  type="url"
                  value={form.portfolioUrl}
                  onChange={(e) =>
                    setForm({ ...form, portfolioUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isVerified}
                    onChange={(e) =>
                      setForm({ ...form, isVerified: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-brand-700"
                  />
                  <span>Tampilkan (Verified)</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">Urutan:</span>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                    }
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Mentor"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <AdminMediaGridSkeleton variant="mentor" count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((mentor) => (
            <div
              key={mentor.id}
              className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <img
                src={mentor.photo}
                alt={mentor.name}
                className="h-24 w-20 shrink-0 rounded-xl bg-slate-100 object-cover object-top"
              />
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {mentor.name}
                    </h3>
                    <p className="text-xs font-medium text-brand-700">
                      {mentor.role}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      mentor.isVerified
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {mentor.isVerified ? "Aktif" : "Draft"}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {mentor.bio}
                </p>
                <div className="mt-auto flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(mentor)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteId === mentor.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(mentor.id)}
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
                      onClick={() => setConfirmDeleteId(mentor.id)}
                      className="rounded-lg border border-red-200 p-1 text-red-700 hover:bg-red-50"
                      aria-label={`Hapus ${mentor.name}`}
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
