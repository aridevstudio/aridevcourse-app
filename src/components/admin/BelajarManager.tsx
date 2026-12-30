import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  MessageSquare,
  Play,
  Plus,
  Receipt,
  Save,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { BelajarPaymentsTab } from "./BelajarPaymentsTab";
import { ImageUploadField } from "./ImageUploadField";
import { StarRatingDisplay } from "../belajar/CourseReviewModal";
import {
  AdminListCardsSkeleton,
  AdminTableSkeleton,
} from "../shared/Skeleton";
import { useSiteData } from "../../context/SiteDataContext";
import {
  createAdminBelajarCourse,
  deleteAdminBelajarCourse,
  deleteAdminBelajarReview,
  fetchAdminBelajarCourses,
  fetchAdminBelajarDiscussions,
  fetchAdminBelajarEnrollments,
  fetchAdminBelajarReviews,
  patchAdminBelajarEnrollment,
  replyAdminBelajarDiscussion,
  saveAdminBelajarCurriculum,
  toggleAdminBelajarReviewVisibility,
  updateAdminBelajarCourse,
  type AdminBelajarCourse,
  type AdminBelajarEnrollment,
  type BelajarCourseReview,
  type BelajarDiscussionItem,
} from "../../lib/belajarApi";
import { formatRupiah } from "../../lib/utils";

type SubTab = "courses" | "payments" | "enrollments" | "discussions" | "reviews";

interface EditableCourseForm {
  id: string | null;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  thumbnail: string;
  trailerUrl: string;
  price: number;
  totalDurationLabel: string;
  toolsText: string;
  outcomesText: string;
  instructorId: string;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
}

interface EditableLesson {
  id?: string;
  title: string;
  summary: string;
  videoUrl: string;
  durationLabel: string;
  isFreePreview: boolean;
  resourcesText: string; // format: "Title | https://..." per line
}

interface EditableChapter {
  id?: string;
  title: string;
  lessons: EditableLesson[];
}

const EMPTY_COURSE: EditableCourseForm = {
  id: null,
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  category: "Vibe Coding & AI",
  level: "Pemula",
  thumbnail: "/assets/belajar/vibe-coding.jpg",
  trailerUrl: "",
  price: 0,
  totalDurationLabel: "2 Jam 30 Menit",
  toolsText: "VS Code\nReact\nTailwind CSS",
  outcomesText: "Membangun aplikasi web fungsional\nMemahami alur deploy produksi",
  instructorId: "",
  isFeatured: false,
  isPublished: true,
  sortOrder: 10,
};

function parseResourcesText(raw: string) {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const sep = line.indexOf("|");
      if (sep === -1) return { title: "Lampiran", url: line };
      return {
        title: line.slice(0, sep).trim() || "Lampiran",
        url: line.slice(sep + 1).trim(),
      };
    })
    .filter((r) => r.url.startsWith("http://") || r.url.startsWith("https://"));
}

export function BelajarManager({ token }: { token: string }) {
  const { mentors } = useSiteData();
  const [subTab, setSubTab] = useState<SubTab>("courses");

  const [courses, setCourses] = useState<AdminBelajarCourse[]>([]);
  const [enrollments, setEnrollments] = useState<AdminBelajarEnrollment[]>([]);
  const [discussions, setDiscussions] = useState<BelajarDiscussionItem[]>([]);
  const [reviews, setReviews] = useState<BelajarCourseReview[]>([]);
  const [reviewFilterStatus, setReviewFilterStatus] = useState<"all" | "pending" | "published">("all");
  const [reviewCourseFilter, setReviewCourseFilter] = useState<string>("all");
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Course CRUD form
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EditableCourseForm>(EMPTY_COURSE);
  const [savingCourse, setSavingCourse] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Curriculum editor
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [chaptersDraft, setChaptersDraft] = useState<EditableChapter[]>([]);
  const [savingCurr, setSavingCurr] = useState(false);

  // Reply state
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, eRes, dRes, rRes] = await Promise.all([
        fetchAdminBelajarCourses(token),
        fetchAdminBelajarEnrollments(token),
        fetchAdminBelajarDiscussions(token),
        fetchAdminBelajarReviews(token).catch(() => ({ items: [] })),
      ]);
      setCourses(cRes.items);
      setEnrollments(eRes.items);
      setDiscussions(dRes.items);
      setReviews(rRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data LMS Video.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function openCreate() {
    setForm({ ...EMPTY_COURSE, instructorId: mentors[0]?.id ?? "" });
    setShowForm(true);
    setError(null);
  }

  function openEdit(c: AdminBelajarCourse) {
    setForm({
      id: c.id,
      title: c.title,
      slug: c.slug,
      subtitle: c.subtitle,
      description: c.description,
      category: c.category,
      level: c.level,
      thumbnail: c.thumbnail,
      trailerUrl: c.trailerUrl,
      price: c.price,
      totalDurationLabel: c.totalDurationLabel,
      toolsText: c.tools.join("\n"),
      outcomesText: c.outcomes.join("\n"),
      instructorId: c.instructorId || "",
      isFeatured: c.isFeatured,
      isPublished: c.isPublished,
      sortOrder: c.sortOrder,
    });
    setShowForm(true);
    setError(null);
  }

  async function handleSaveCourse(e: FormEvent) {
    e.preventDefault();
    setSavingCourse(true);
    setError(null);
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      subtitle: form.subtitle.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      level: form.level,
      thumbnail: form.thumbnail.trim(),
      trailerUrl: form.trailerUrl.trim(),
      price: Number(form.price) || 0,
      totalDurationLabel: form.totalDurationLabel.trim(),
      tools: form.toolsText.split("\n").map((s) => s.trim()).filter(Boolean),
      outcomes: form.outcomesText.split("\n").map((s) => s.trim()).filter(Boolean),
      instructorId: form.instructorId || null,
      isFeatured: form.isFeatured,
      isPublished: form.isPublished,
      sortOrder: Number(form.sortOrder) || 10,
    };

    try {
      if (form.id) {
        await updateAdminBelajarCourse(token, form.id, payload);
        notify("Kelas video berhasil diperbarui.");
      } else {
        await createAdminBelajarCourse(token, payload);
        notify("Kelas video baru berhasil dibuat.");
      }
      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan kelas video.");
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleDeleteCourse(id: string) {
    try {
      await deleteAdminBelajarCourse(token, id);
      setConfirmDeleteId(null);
      notify("Kelas video dihapus.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus kelas video.");
    }
  }

  function openCurriculumEditor(course: AdminBelajarCourse) {
    if (editingCourseId === course.id) {
      setEditingCourseId(null);
      return;
    }
    setChaptersDraft(
      course.chapters.map((ch) => ({
        id: ch.id,
        title: ch.title,
        lessons: ch.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          summary: l.summary,
          videoUrl: l.videoUrl,
          durationLabel: l.durationLabel,
          isFreePreview: l.isFreePreview,
          resourcesText: l.resources.map((r) => `${r.title} | ${r.url}`).join("\n"),
        })),
      }))
    );
    setEditingCourseId(course.id);
  }

  async function handleSaveCurriculum(courseId: string) {
    setSavingCurr(true);
    setError(null);
    try {
      await saveAdminBelajarCurriculum(
        token,
        courseId,
        chaptersDraft.map((ch) => ({
          id: ch.id,
          title: ch.title,
          lessons: ch.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            summary: l.summary,
            videoUrl: l.videoUrl.trim(),
            durationLabel: l.durationLabel.trim() || "08:00",
            isFreePreview: l.isFreePreview,
            resources: parseResourcesText(l.resourcesText),
          })),
        }))
      );
      notify("Kurikulum bab & materi video tersimpan.");
      setEditingCourseId(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan kurikulum.");
    } finally {
      setSavingCurr(false);
    }
  }

  async function handleUpdateAccess(
    enr: AdminBelajarEnrollment,
    nextStatus: "aktif" | "menunggu_konfirmasi" | "dibatalkan"
  ) {
    try {
      await patchAdminBelajarEnrollment(token, enr.id, {
        accessStatus: nextStatus,
        adminNotes: enr.adminNotes,
      });
      notify(`Akses ${enr.studentName} diubah menjadi ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui akses siswa.");
    }
  }

  async function handleSendReply(d: BelajarDiscussionItem) {
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      await replyAdminBelajarDiscussion(token, {
        courseId: d.courseId,
        lessonId: d.lessonId,
        parentId: d.id,
        authorName: "Mentor Tekunara",
        body: replyText.trim(),
      });
      setReplyTargetId(null);
      setReplyText("");
      notify("Balasan mentor berhasil dikirim.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim balasan.");
    } finally {
      setSendingReply(false);
    }
  }

  async function handleToggleReviewVisibility(rev: BelajarCourseReview) {
    try {
      const next = !rev.isPublished;
      await toggleAdminBelajarReviewVisibility(token, rev.id, next);
      notify(
        next
          ? "Ulasan terpilih berhasil dipublikasikan ke halaman publik."
          : "Ulasan ditarik dari tampilan publik."
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status publikasi ulasan.");
    }
  }

  async function handleDeleteReview(id: string) {
    try {
      await deleteAdminBelajarReview(token, id);
      setConfirmDeleteReviewId(null);
      notify("Ulasan dihapus permanen.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus ulasan.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            LMS Kelas Video (Belajar Mandiri)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola kelas video bergaya BuildWithAngga: bab, tautan video
            YouTube/Vimeo/MP4, file source code, akses siswa, dan diskusi Q&amp;A.
          </p>
        </div>
        {subTab === "courses" && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Kelas Video</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "courses" as SubTab, label: `Kelas & Kurikulum (${courses.length})`, icon: Play },
          { id: "payments" as SubTab, label: "Pembayaran & Verifikasi", icon: Receipt },
          { id: "enrollments" as SubTab, label: `Akses Siswa (${enrollments.length})`, icon: Users },
          { id: "discussions" as SubTab, label: `Diskusi Q&A (${discussions.length})`, icon: MessageSquare },
          {
            id: "reviews" as SubTab,
            label: (() => {
              const pending = reviews.filter((r) => !r.isPublished).length;
              return pending > 0
                ? `Ulasan Lulusan (${reviews.length} · ${pending} Baru)`
                : `Ulasan Lulusan (${reviews.length})`;
            })(),
            icon: Star,
          },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              subTab === id
                ? "bg-brand-950 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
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

      {loading ? (
        subTab === "enrollments" || subTab === "payments" ? (
          <AdminTableSkeleton columns={5} rows={4} />
        ) : (
          <AdminListCardsSkeleton rows={3} />
        )
      ) : (
        <>
          {subTab === "courses" && (
            <div className="space-y-4">
              {showForm && (
                <form
                  onSubmit={handleSaveCourse}
                  className="space-y-4 rounded-2xl border border-brand-200 bg-white p-6"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      {form.id ? "Edit Kelas Video" : "Tambah Kelas Video Baru"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Judul Kelas
                      </label>
                      <input
                        type="text"
                        required
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Slug URL
                      </label>
                      <input
                        type="text"
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                        placeholder="vibe-coding"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Kategori
                      </label>
                      <input
                        type="text"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Level
                      </label>
                      <select
                        value={form.level}
                        onChange={(e) => setForm({ ...form, level: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="Pemula">Pemula</option>
                        <option value="Menengah">Menengah</option>
                        <option value="Semua Level">Semua Level</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Harga (Rp, isi 0 untuk Gratis)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Total Durasi
                      </label>
                      <input
                        type="text"
                        value={form.totalDurationLabel}
                        onChange={(e) =>
                          setForm({ ...form, totalDurationLabel: e.target.value })
                        }
                        placeholder="2 Jam 45 Menit"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Mentor
                      </label>
                      <select
                        value={form.instructorId}
                        onChange={(e) => setForm({ ...form, instructorId: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="">-- Pilih Mentor --</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Urutan
                      </label>
                      <input
                        type="number"
                        value={form.sortOrder}
                        onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <ImageUploadField
                        label="Thumbnail Kelas Video (1080 × 1080 px)"
                        value={form.thumbnail}
                        onChange={(url) => setForm({ ...form, thumbnail: url })}
                        token={token}
                        targetSize={{ width: 1080, height: 1080, fit: "cover" }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        URL Trailer (YouTube/Vimeo/MP4)
                      </label>
                      <input
                        type="url"
                        value={form.trailerUrl}
                        onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })}
                        placeholder="https://youtube.com/watch?v=..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Subjudul Singkat
                    </label>
                    <input
                      type="text"
                      value={form.subtitle}
                      onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Deskripsi Lengkap
                    </label>
                    <textarea
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Tools (satu per baris)
                      </label>
                      <textarea
                        rows={3}
                        value={form.toolsText}
                        onChange={(e) => setForm({ ...form, toolsText: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Yang Dipelajari (satu per baris)
                      </label>
                      <textarea
                        rows={3}
                        value={form.outcomesText}
                        onChange={(e) => setForm({ ...form, outcomesText: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-700">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={form.isFeatured}
                        onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      />
                      Sorotan Utama (Hero)
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={form.isPublished}
                        onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                      />
                      Dipublikasikan
                    </label>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingCourse}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{savingCourse ? "Menyimpan..." : "Simpan Kelas"}</span>
                    </button>
                  </div>
                </form>
              )}

              {courses.map((course) => {
                const isExpanded = editingCourseId === course.id;
                return (
                  <div
                    key={course.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {course.thumbnail && (
                            <img
                              src={course.thumbnail}
                              alt={course.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="text-base font-bold text-slate-900">
                            {course.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-600 tabular-nums">
                            {course.category} · {course.level} ·{" "}
                            {course.price <= 0 ? "Gratis" : formatRupiah(course.price)} ·{" "}
                            {course.chapterCount} Bab · {course.lessonCount} Video ·{" "}
                            {course.studentCount} siswa aktif
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openCurriculumEditor(course)}
                          className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>Kelola Bab &amp; Video</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(course)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === course.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteCourse(course.id)}
                              className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(course.id)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            aria-label={`Hapus ${course.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-800">
                            Editor Kurikulum (Bab &amp; Materi Video)
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setChaptersDraft((prev) => [
                                  ...prev,
                                  {
                                    title: `Bab ${prev.length + 1}: Topik Baru`,
                                    lessons: [],
                                  },
                                ])
                              }
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              + Tambah Bab
                            </button>
                            <button
                              type="button"
                              disabled={savingCurr}
                              onClick={() => void handleSaveCurriculum(course.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                            >
                              <Save className="h-3.5 w-3.5" />
                              <span>{savingCurr ? "Menyimpan..." : "Simpan Kurikulum"}</span>
                            </button>
                          </div>
                        </div>

                        {chaptersDraft.map((ch, ci) => (
                          <div
                            key={ci}
                            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={ch.title}
                                onChange={(e) => {
                                  const next = [...chaptersDraft];
                                  next[ci] = { ...ch, title: e.target.value };
                                  setChaptersDraft(next);
                                }}
                                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...chaptersDraft];
                                  next[ci] = {
                                    ...ch,
                                    lessons: [
                                      ...ch.lessons,
                                      {
                                        title: `Materi ${ch.lessons.length + 1}`,
                                        summary: "",
                                        videoUrl: "",
                                        durationLabel: "10:00",
                                        isFreePreview: false,
                                        resourcesText: "",
                                      },
                                    ],
                                  };
                                  setChaptersDraft(next);
                                }}
                                className="rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800"
                              >
                                + Video
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setChaptersDraft((prev) =>
                                    prev.filter((_, idx) => idx !== ci)
                                  )
                                }
                                className="rounded-lg p-1.5 text-red-600 hover:bg-red-100"
                                aria-label="Hapus bab"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {ch.lessons.map((l, li) => (
                              <div
                                key={li}
                                className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                              >
                                <div className="grid gap-2 sm:grid-cols-12">
                                  <input
                                    type="text"
                                    value={l.title}
                                    onChange={(e) => {
                                      const next = [...chaptersDraft];
                                      next[ci].lessons[li] = {
                                        ...l,
                                        title: e.target.value,
                                      };
                                      setChaptersDraft(next);
                                    }}
                                    placeholder="Judul video"
                                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-6"
                                  />
                                  <input
                                    type="text"
                                    value={l.durationLabel}
                                    onChange={(e) => {
                                      const next = [...chaptersDraft];
                                      next[ci].lessons[li] = {
                                        ...l,
                                        durationLabel: e.target.value,
                                      };
                                      setChaptersDraft(next);
                                    }}
                                    placeholder="12:30"
                                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono sm:col-span-2"
                                  />
                                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 sm:col-span-3">
                                    <input
                                      type="checkbox"
                                      checked={l.isFreePreview}
                                      onChange={(e) => {
                                        const next = [...chaptersDraft];
                                        next[ci].lessons[li] = {
                                          ...l,
                                          isFreePreview: e.target.checked,
                                        };
                                        setChaptersDraft(next);
                                      }}
                                    />
                                    Preview Gratis
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...chaptersDraft];
                                      next[ci].lessons = ch.lessons.filter(
                                        (_, idx) => idx !== li
                                      );
                                      setChaptersDraft(next);
                                    }}
                                    className="justify-self-end rounded p-1 text-red-600 hover:bg-red-50 sm:col-span-1"
                                    aria-label="Hapus materi"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <input
                                  type="url"
                                  value={l.videoUrl}
                                  onChange={(e) => {
                                    const next = [...chaptersDraft];
                                    next[ci].lessons[li] = {
                                      ...l,
                                      videoUrl: e.target.value,
                                    };
                                    setChaptersDraft(next);
                                  }}
                                  placeholder="URL Video YouTube / Vimeo / .mp4 (https://...)"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                                <p className="text-[11px] text-slate-500">
                                  Proteksi anti-share otomatis aktif di player (klik kanan, salin, unduh, &amp; tombol bagikan diblokir + watermark akun siswa). Untuk keamanan maksimal, setel YouTube ke <strong>Unlisted</strong> atau Vimeo ke <strong>Domain Restriction</strong> khusus domain website Anda.
                                </p>
                                <input
                                  type="text"
                                  value={l.summary}
                                  onChange={(e) => {
                                    const next = [...chaptersDraft];
                                    next[ci].lessons[li] = {
                                      ...l,
                                      summary: e.target.value,
                                    };
                                    setChaptersDraft(next);
                                  }}
                                  placeholder="Ringkasan singkat materi"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                                <textarea
                                  rows={2}
                                  value={l.resourcesText}
                                  onChange={(e) => {
                                    const next = [...chaptersDraft];
                                    next[ci].lessons[li] = {
                                      ...l,
                                      resourcesText: e.target.value,
                                    };
                                    setChaptersDraft(next);
                                  }}
                                  placeholder="Lampiran (satu per baris): Starter Code | https://github.com/..."
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {subTab === "payments" && (
            <BelajarPaymentsTab token={token} onChanged={() => void loadAll()} />
          )}

          {subTab === "enrollments" && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                    <th className="px-4 py-3">Siswa</th>
                    <th className="px-4 py-3">Kelas Video</th>
                    <th className="px-4 py-3">Progres</th>
                    <th className="px-4 py-3">Status Akses</th>
                    <th className="px-4 py-3">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Belum ada siswa yang mendaftar kelas video.
                      </td>
                    </tr>
                  ) : (
                    enrollments.map((enr) => (
                      <tr key={enr.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{enr.studentName}</p>
                          <p className="text-[11px] text-slate-500">{enr.studentEmail}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{enr.courseTitle}</p>
                          <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {enr.priceSnapshot <= 0
                              ? "Gratis"
                              : formatRupiah(enr.priceSnapshot)}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">
                          {enr.completedLessons}/{enr.totalLessons} ({enr.progressPercent}%)
                          {enr.certificateCode && (
                            <p className="text-[10px] font-bold text-brand-700">
                              {enr.certificateCode}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {enr.accessStatus === "aktif" ? (
                            <span className="text-brand-700">Aktif</span>
                          ) : enr.accessStatus === "menunggu_konfirmasi" ? (
                            <span className="text-amber-700">Menunggu Konfirmasi</span>
                          ) : (
                            <span className="text-red-700">Dibatalkan</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {enr.accessStatus !== "aktif" && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateAccess(enr, "aktif")}
                                className="rounded-lg bg-brand-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                Aktifkan
                              </button>
                            )}
                            {enr.accessStatus === "aktif" && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateAccess(enr, "dibatalkan")}
                                className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                              >
                                Nonaktifkan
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

          {subTab === "discussions" && (
            <div className="space-y-3">
              {discussions.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Belum ada pertanyaan diskusi dari siswa.
                </div>
              ) : (
                discussions.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <p className="text-xs text-slate-500">
                      <strong className="text-slate-900">{d.authorName}</strong> (
                      {d.authorType === "mentor" ? "Mentor" : "Siswa"}) ·{" "}
                      {d.courseTitle} — {d.lessonTitle}
                    </p>
                    <p className="mt-1.5 text-sm text-slate-800">{d.body}</p>
                    {replyTargetId === d.id ? (
                      <div className="mt-3 space-y-2">
                        <textarea
                          rows={2}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Tulis balasan mentor..."
                          className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={sendingReply}
                            onClick={() => void handleSendReply(d)}
                            className="rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            {sendingReply ? "Mengirim..." : "Kirim Balasan"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTargetId(null);
                              setReplyText("");
                            }}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      d.authorType === "student" && (
                        <button
                          type="button"
                          onClick={() => setReplyTargetId(d.id)}
                          className="mt-2 text-xs font-semibold text-brand-700 hover:underline"
                        >
                          Balas sebagai Mentor
                        </button>
                      )
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {subTab === "reviews" && (() => {
            const publishedCount = reviews.filter((r) => r.isPublished).length;
            const pendingCount = reviews.length - publishedCount;
            const filteredReviews = reviews.filter((rev) => {
              if (reviewFilterStatus === "pending" && rev.isPublished) return false;
              if (reviewFilterStatus === "published" && !rev.isPublished) return false;
              if (reviewCourseFilter !== "all" && rev.courseId !== reviewCourseFilter) {
                return false;
              }
              return true;
            });

            return (
              <div className="space-y-4">
                {/* Curation Info & Counters */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Total Ulasan Masuk</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                      {reviews.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <p className="text-xs font-medium text-amber-800">Menunggu Kurasi (Privat)</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-amber-900 tabular-nums">
                      {pendingCount}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <p className="text-xs font-medium text-emerald-800">Dipublikasikan ke Publik</p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-900 tabular-nums">
                      {publishedCount}
                    </p>
                  </div>
                </div>

                {/* Filter Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "all" as const, label: `Semua (${reviews.length})` },
                      { id: "pending" as const, label: `Menunggu Kurasi (${pendingCount})` },
                      { id: "published" as const, label: `Dipublikasikan (${publishedCount})` },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReviewFilterStatus(opt.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          reviewFilterStatus === opt.id
                            ? "bg-brand-950 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Filter ulasan berdasarkan kelas"
                    value={reviewCourseFilter}
                    onChange={(e) => setReviewCourseFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <option value="all">Semua Kelas</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                {reviews.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    Belum ada ulasan lulusan dari siswa yang menyelesaikan kelas. Ulasan baru otomatis masuk ke antrean kurasi sebelum dipublikasikan.
                  </div>
                ) : filteredReviews.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    Tidak ada ulasan yang sesuai filter saat ini.
                  </div>
                ) : (
                  filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className={`rounded-2xl border bg-white p-4 sm:p-5 ${
                        rev.isPublished ? "border-emerald-200" : "border-slate-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">
                              {rev.studentName}
                            </p>
                            <StarRatingDisplay rating={rev.rating} size="xs" />
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                rev.isPublished
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {rev.isPublished ? "Dipublikasikan ke Publik" : "Menunggu Kurasi (Privat)"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {rev.courseTitle || rev.courseId}
                            {rev.updatedAt
                              ? ` · ${new Date(rev.updatedAt).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}`
                              : ""}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleReviewVisibility(rev)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                              rev.isPublished
                                ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                : "bg-brand-700 text-white hover:bg-brand-800"
                            }`}
                          >
                            {rev.isPublished ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Tarik dari Publik</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Publikasikan ke Publik</span>
                              </>
                            )}
                          </button>

                          {confirmDeleteReviewId === rev.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteReview(rev.id)}
                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteReviewId(null)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteReviewId(rev.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                              aria-label={`Hapus ulasan ${rev.studentName}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                        {rev.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
