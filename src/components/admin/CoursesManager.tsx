import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExternalLink, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { Instructor } from "../../types/article";
import type {
  Course,
  CourseFaq,
  CourseLevel,
  CurriculumModule,
  LearningFormat,
  LearningPathType,
} from "../../types/course";
import {
  adminCreate,
  adminDelete,
  adminList,
  adminUpdate,
} from "../../lib/api";
import { formatRupiah } from "../../lib/utils";
import { AdminTableSkeleton } from "../shared/Skeleton";
import { ImageUploadField } from "./ImageUploadField";

interface CoursesManagerProps {
  token: string;
  onDataChange: () => void;
}

type CourseFormState = {
  title: string;
  slug: string;
  category: string;
  pathType: LearningPathType;
  level: CourseLevel;
  levelLabelId: string;
  duration: string;
  totalMeetings: string;
  format: LearningFormat[];
  price: string;
  thumbnail: string;
  description: string;
  longDescription: string;
  learningOutcomesText: string;
  skillsGainedText: string;
  targetParticipantsText: string;
  prerequisitesText: string;
  curriculum: CurriculumModule[];
  faqs: CourseFaq[];
  instructorId: string;
  isFeatured: boolean;
  isPublished: boolean;
};

const EMPTY_COURSE: CourseFormState = {
  title: "",
  slug: "",
  category: "Full-Stack Web Development",
  pathType: "hard-skills",
  level: "Beginner",
  levelLabelId: "Pemula",
  duration: "4 Minggu",
  totalMeetings: "",
  format: ["Online", "Offline"],
  price: "",
  thumbnail: "",
  description: "",
  longDescription: "",
  learningOutcomesText: "",
  skillsGainedText: "",
  targetParticipantsText: "",
  prerequisitesText: "",
  curriculum: [{ title: "", description: "" }],
  faqs: [],
  instructorId: "",
  isFeatured: false,
  isPublished: true,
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

export function CoursesManager({ token, onDataChange }: CoursesManagerProps) {
  const [items, setItems] = useState<Course[]>([]);
  const [mentors, setMentors] = useState<Instructor[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CourseFormState>(EMPTY_COURSE);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, mentorRes] = await Promise.all([
        adminList<Course>("courses", token),
        adminList<Instructor>("mentors", token),
      ]);
      setItems(courseRes.items);
      setMentors(mentorRes.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat program.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_COURSE);
    setFormOpen(true);
  }

  function openEdit(c: Course) {
    setEditingId(c.id);
    setForm({
      title: c.title,
      slug: c.slug,
      category: c.category,
      pathType: c.pathType,
      level: c.level,
      levelLabelId: c.levelLabelId,
      duration: c.duration,
      totalMeetings:
        typeof c.totalMeetings === "number" && c.totalMeetings > 0
          ? String(c.totalMeetings)
          : "",
      format: c.format.length > 0 ? c.format : ["Online"],
      price: typeof c.price === "number" ? String(c.price) : "",
      thumbnail: c.thumbnail,
      description: c.description,
      longDescription: c.longDescription,
      learningOutcomesText: toLines(c.learningOutcomes),
      skillsGainedText: toLines(c.skillsGained),
      targetParticipantsText: toLines(c.targetParticipants),
      prerequisitesText: toLines(c.prerequisites),
      curriculum: c.curriculum.length > 0 ? c.curriculum : [{ title: "", description: "" }],
      faqs: c.faqs ?? [],
      instructorId: c.instructorId ?? "",
      isFeatured: c.isFeatured,
      isPublished: c.isPublished,
    });
    setFormOpen(true);
  }

  function toggleFormat(fmt: LearningFormat) {
    setForm((prev) => {
      const exists = prev.format.includes(fmt);
      const next = exists
        ? prev.format.filter((item) => item !== fmt)
        : [...prev.format, fmt];
      return { ...prev, format: next.length > 0 ? next : [fmt] };
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title,
        slug: form.slug,
        category: form.category,
        pathType: form.pathType,
        level: form.level,
        levelLabelId: form.levelLabelId,
        duration: form.duration,
        totalMeetings: form.totalMeetings.trim()
          ? (() => {
              const n = Math.round(Number(form.totalMeetings));
              return Number.isFinite(n) && n > 0 ? Math.min(500, n) : null;
            })()
          : null,
        format: form.format,
        price: form.price.trim() ? Number(form.price.replace(/[^\d]/g, "")) : null,
        thumbnail: form.thumbnail,
        description: form.description,
        longDescription: form.longDescription || form.description,
        learningOutcomes: fromLines(form.learningOutcomesText),
        skillsGained: fromLines(form.skillsGainedText),
        targetParticipants: fromLines(form.targetParticipantsText),
        prerequisites: fromLines(form.prerequisitesText),
        curriculum: form.curriculum.filter((m) => m.title.trim().length > 0),
        faqs: form.faqs.filter((f) => f.question.trim() && f.answer.trim()),
        instructorId: form.instructorId || null,
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
        seo: {
          title: `${form.title} | ARIDEV STUDIO`,
          description: form.description,
        },
      };

      if (editingId) {
        await adminUpdate("courses", editingId, payload, token);
      } else {
        await adminCreate("courses", payload, token);
      }
      setFormOpen(false);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan program.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminDelete("courses", id, token);
      setConfirmDeleteId(null);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus program.");
    }
  }

  const q = search.trim().toLowerCase();
  const visible = q
    ? items.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      )
    : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Program &amp; Kursus
          </h2>
          <p className="text-sm text-slate-600">
            Kelola katalog kursus Online/Offline, kurikulum, fasilitas, harga, dan mentor.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Program</span>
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
          className="space-y-5 rounded-2xl border border-brand-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? "Edit Program / Kursus" : "Tambah Program / Kursus Baru"}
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
            label="Thumbnail / Sampul Kursus & Program (1080 × 1080 px)"
            value={form.thumbnail}
            onChange={(url) => setForm({ ...form, thumbnail: url })}
            token={token}
            targetSize={{ width: 1080, height: 1080, fit: "cover" }}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Judul Program *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Slug URL (otomatis jika kosong)</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="belajar-nextjs-pemula"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Kategori</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Jalur</label>
                <select
                  value={form.pathType}
                  onChange={(e) =>
                    setForm({ ...form, pathType: e.target.value as LearningPathType })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="hard-skills">Hard Skills</option>
                  <option value="soft-skills">Soft Skills</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Level</label>
                <select
                  value={form.level}
                  onChange={(e) => {
                    const level = e.target.value as CourseLevel;
                    setForm({
                      ...form,
                      level,
                      levelLabelId:
                        level === "Beginner"
                          ? "Pemula"
                          : level === "Intermediate"
                          ? "Menengah"
                          : "Lanjutan",
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Durasi</label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="Contoh: 8 Minggu"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Total Pertemuan
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  value={form.totalMeetings}
                  onChange={(e) => setForm({ ...form, totalMeetings: e.target.value })}
                  placeholder="Contoh: 8"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Jadwal dapat disesuaikan dengan waktu siswa.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Harga (Rp, kosong = Hubungi Kami)</label>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="Kosongkan jika konsultasi biaya"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Format Belajar</label>
              <div className="mt-2 flex flex-wrap gap-4">
                {(["Online", "Offline", "Hybrid"] as LearningFormat[]).map((fmt) => (
                  <label key={fmt} className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.format.includes(fmt)}
                      onChange={() => toggleFormat(fmt)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-700"
                    />
                    <span>{fmt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Mentor Pembimbing</label>
              <select
                value={form.instructorId}
                onChange={(e) => setForm({ ...form, instructorId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Belum ditentukan</option>
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Deskripsi Singkat *</label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Deskripsi Lengkap</label>
              <textarea
                rows={3}
                value={form.longDescription}
                onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Hasil Belajar (1 baris per poin)</label>
              <textarea
                rows={3}
                value={form.learningOutcomesText}
                onChange={(e) =>
                  setForm({ ...form, learningOutcomesText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Keterampilan / Tools (1 baris per poin)</label>
              <textarea
                rows={3}
                value={form.skillsGainedText}
                onChange={(e) =>
                  setForm({ ...form, skillsGainedText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Target Peserta (1 baris per poin)</label>
              <textarea
                rows={2}
                value={form.targetParticipantsText}
                onChange={(e) =>
                  setForm({ ...form, targetParticipantsText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Prasyarat (1 baris per poin)</label>
              <textarea
                rows={2}
                value={form.prerequisitesText}
                onChange={(e) =>
                  setForm({ ...form, prerequisitesText: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Curriculum builder */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Modul Kurikulum</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    curriculum: [...form.curriculum, { title: "", description: "" }],
                  })
                }
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                + Tambah Modul
              </button>
            </div>
            {form.curriculum.map((mod, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  placeholder={`Modul ${idx + 1}: Judul`}
                  value={mod.title}
                  onChange={(e) => {
                    const next = [...form.curriculum];
                    next[idx] = { ...mod, title: e.target.value };
                    setForm({ ...form, curriculum: next });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  placeholder="Ringkasan materi modul"
                  value={mod.description}
                  onChange={(e) => {
                    const next = [...form.curriculum];
                    next[idx] = { ...mod, description: e.target.value };
                    setForm({ ...form, curriculum: next });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-7"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      curriculum: form.curriculum.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 sm:col-span-1"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {/* Course FAQs builder */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">FAQ Khusus Kursus</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    faqs: [...form.faqs, { question: "", answer: "" }],
                  })
                }
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                + Tambah FAQ Kursus
              </button>
            </div>
            {form.faqs.map((faq, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  placeholder="Pertanyaan"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...form.faqs];
                    next[idx] = { ...faq, question: e.target.value };
                    setForm({ ...form, faqs: next });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  placeholder="Jawaban"
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...form.faqs];
                    next[idx] = { ...faq, answer: e.target.value };
                    setForm({ ...form, faqs: next });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-7"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      faqs: form.faqs.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 sm:col-span-1"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-700"
              />
              <span>Tampilkan sebagai Unggulan di Beranda</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm({ ...form, isPublished: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-brand-700"
              />
              <span>Publikasikan</span>
            </label>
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
              {saving ? "Menyimpan..." : "Simpan Program"}
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-sm">
        <Search
          className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari program atau kategori..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-brand-700 focus:outline-none"
        />
      </div>

      {loading ? (
        <AdminTableSkeleton columns={5} rows={5} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Biaya</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((course) => (
                <tr key={course.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{course.title}</p>
                    <p className="text-xs text-slate-500">
                      {course.category} · {course.curriculum.length} modul
                      {typeof course.totalMeetings === "number" && course.totalMeetings > 0
                        ? ` · ${course.totalMeetings} pertemuan`
                        : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {course.format.join(", ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {formatRupiah(course.price)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold ${
                          course.isPublished
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {course.isPublished ? "Terbit" : "Draft"}
                      </span>
                      {course.isFeatured && (
                        <span className="rounded-md bg-brand-100 px-2 py-0.5 font-semibold text-brand-800">
                          Unggulan
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/kursus/${course.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        aria-label={`Lihat halaman ${course.title}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(course)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {confirmDeleteId === course.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(course.id)}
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
                          onClick={() => setConfirmDeleteId(course.id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          aria-label={`Hapus ${course.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
