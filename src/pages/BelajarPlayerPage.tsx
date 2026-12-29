import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  FileCode2,
  Lock,
  MessageCircle,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Save,
  Send,
  Star,
  StickyNote,
  X,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BelajarAuthForm } from "../components/belajar/BelajarAuthForm";
import { CertificatePreviewModal } from "../components/belajar/CertificatePreviewModal";
import {
  CourseReviewForm,
  CourseReviewModal,
  StarRatingDisplay,
} from "../components/belajar/CourseReviewModal";
import { ProtectedVideoPlayer } from "../components/belajar/ProtectedVideoPlayer";
import { useBelajarAuth } from "../context/BelajarAuthContext";
import { useSiteData } from "../context/SiteDataContext";
import {
  enrollBelajarCourse,
  fetchBelajarCourseBySlug,
  fetchBelajarCourseReviews,
  fetchLessonDiscussions,
  isSafeDisplayUrl,
  parseSafeVideoEmbed,
  postLessonDiscussion,
  saveLessonNote,
  toggleLessonComplete,
  type BelajarCourseDetail,
  type BelajarCourseReview,
  type BelajarDiscussionItem,
  type BelajarLesson,
} from "../lib/belajarApi";
import { usePageSeo } from "../lib/seo";
import { formatRupiah } from "../lib/utils";

type PlayerTab = "summary" | "resources" | "notes" | "discussion" | "reviews";

export function BelajarPlayerPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, student } = useBelajarAuth();
  const { settings } = useSiteData();

  const [course, setCourse] = useState<BelajarCourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [openChapters, setOpenChapters] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<PlayerTab>("summary");

  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Block save/source/devtools shortcuts while viewing protected private video lessons
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;

      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      if (
        e.key === "F12" ||
        (ctrl && (key === "s" || key === "u")) ||
        (ctrl && e.shiftKey && (key === "i" || key === "j" || key === "c"))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
  const [noteStatus, setNoteStatus] = useState<string | null>(null);

  const [discussions, setDiscussions] = useState<BelajarDiscussionItem[]>([]);
  const [loadingDisc, setLoadingDisc] = useState(false);
  const [discDraft, setDiscDraft] = useState("");
  const [postingDisc, setPostingDisc] = useState(false);
  const [discError, setDiscError] = useState<string | null>(null);

  const [togglingComplete, setTogglingComplete] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [justCompletedCourse, setJustCompletedCourse] = useState(false);
  const [courseReviews, setCourseReviews] = useState<BelajarCourseReview[]>([]);
  const [reviewStats, setReviewStats] = useState<{ average: number; total: number }>({
    average: 0,
    total: 0,
  });
  const [myReview, setMyReview] = useState<BelajarCourseReview | null>(null);
  const [reviewToast, setReviewToast] = useState<string | null>(null);

  const loadCourseReviews = useCallback(async (courseId: string) => {
    try {
      const revRes = await fetchBelajarCourseReviews(courseId);
      setCourseReviews(revRes.items);
      setReviewStats({
        average: revRes.averageRating,
        total: revRes.totalCount,
      });
      setMyReview(revRes.myReview);
    } catch {
      // Keep non-blocking if reviews fail to load
    }
  }, []);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBelajarCourseBySlug(slug, token);
      setCourse(res.item);
      setOpenChapters((prev) =>
        prev.length > 0 ? prev : res.item.chapters.map((c) => c.id)
      );
      void loadCourseReviews(res.item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ruang belajar tidak ditemukan.");
    } finally {
      setLoading(false);
    }
  }, [slug, token, loadCourseReviews]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const flatLessons = useMemo(() => {
    if (!course) return [] as { chapterTitle: string; lesson: BelajarLesson }[];
    const list: { chapterTitle: string; lesson: BelajarLesson }[] = [];
    for (const ch of course.chapters) {
      for (const l of ch.lessons) {
        list.push({ chapterTitle: ch.title, lesson: l });
      }
    }
    return list;
  }, [course]);

  const requestedLessonId = searchParams.get("lesson") || "";
  const activeEntry = useMemo(() => {
    if (flatLessons.length === 0) return null;
    if (requestedLessonId) {
      const found = flatLessons.find((e) => e.lesson.id === requestedLessonId);
      if (found) return found;
    }
    if (course?.enrollment?.lastLessonId) {
      const last = flatLessons.find((e) => e.lesson.id === course.enrollment?.lastLessonId);
      if (last) return last;
    }
    return flatLessons[0];
  }, [flatLessons, requestedLessonId, course]);

  const activeIndex = activeEntry
    ? flatLessons.findIndex((e) => e.lesson.id === activeEntry.lesson.id)
    : -1;
  const prevEntry = activeIndex > 0 ? flatLessons[activeIndex - 1] : null;
  const nextEntry =
    activeIndex >= 0 && activeIndex < flatLessons.length - 1
      ? flatLessons[activeIndex + 1]
      : null;

  usePageSeo({
    title: activeEntry && course
      ? `${activeEntry.lesson.title} — ${course.title}`
      : "Ruang Belajar Video | ARIDEV LMS",
    description: "Pemutar video dan kurikulum kelas mandiri ARIDEV STUDIO CREATIVE.",
    canonicalPath: `/belajar/${slug}/play`,
    noIndex: true,
  });

  useEffect(() => {
    setNoteDraft(activeEntry?.lesson.note ?? "");
    setNoteStatus(null);
  }, [activeEntry?.lesson.id, activeEntry?.lesson.note]);

  const loadDiscussions = useCallback(async () => {
    if (!slug || !activeEntry?.lesson.id) return;
    setLoadingDisc(true);
    try {
      const res = await fetchLessonDiscussions(slug, activeEntry.lesson.id);
      setDiscussions(res.items);
    } catch {
      setDiscussions([]);
    } finally {
      setLoadingDisc(false);
    }
  }, [slug, activeEntry?.lesson.id]);

  useEffect(() => {
    if (activeTab === "discussion" && activeEntry?.lesson.id) {
      void loadDiscussions();
    }
  }, [activeTab, activeEntry?.lesson.id, loadDiscussions]);

  function selectLesson(lessonId: string) {
    setSearchParams({ lesson: lessonId }, { replace: true });
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }

  async function handleToggleComplete() {
    if (!course || !activeEntry) return;
    if (!token || !student) {
      setShowAuth(true);
      return;
    }
    setTogglingComplete(true);
    try {
      const targetState = !activeEntry.lesson.isCompleted;
      const res = await toggleLessonComplete(
        token,
        course.slug,
        activeEntry.lesson.id,
        targetState
      );
      setCourse((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          completedLessons: res.completedLessons,
          progressPercent: res.percent,
          enrollment: prev.enrollment
            ? { ...prev.enrollment, certificateCode: res.certificateCode }
            : prev.enrollment,
          chapters: prev.chapters.map((ch) => ({
            ...ch,
            lessons: ch.lessons.map((l) =>
              l.id === activeEntry.lesson.id ? { ...l, isCompleted: targetState } : l
            ),
          })),
        };
      });
      if (targetState && res.percent === 100 && res.certificateCode) {
        setJustCompletedCourse(true);
        setShowCertModal(true);
      } else if (targetState && nextEntry && nextEntry.lesson.isUnlocked) {
        selectLesson(nextEntry.lesson.id);
      }
    } finally {
      setTogglingComplete(false);
    }
  }

  async function handleSaveNote() {
    if (!course || !activeEntry) return;
    if (!token || !student) {
      setShowAuth(true);
      return;
    }
    setSavingNote(true);
    setNoteStatus(null);
    try {
      await saveLessonNote(token, course.slug, activeEntry.lesson.id, noteDraft);
      setNoteStatus("Catatan tersimpan.");
      setCourse((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          chapters: prev.chapters.map((ch) => ({
            ...ch,
            lessons: ch.lessons.map((l) =>
              l.id === activeEntry.lesson.id ? { ...l, note: noteDraft } : l
            ),
          })),
        };
      });
    } catch {
      setNoteStatus("Gagal menyimpan catatan.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handlePostDiscussion(e: FormEvent) {
    e.preventDefault();
    if (!course || !activeEntry || !discDraft.trim()) return;
    if (!token || !student) {
      setShowAuth(true);
      return;
    }
    setPostingDisc(true);
    setDiscError(null);
    try {
      await postLessonDiscussion(token, course.slug, activeEntry.lesson.id, {
        body: discDraft.trim(),
      });
      setDiscDraft("");
      await loadDiscussions();
    } catch (err) {
      setDiscError(err instanceof Error ? err.message : "Gagal mengirim pertanyaan.");
    } finally {
      setPostingDisc(false);
    }
  }

  async function handleEnrollFromPlayer() {
    if (!course) return;
    if (!token || !student) {
      setShowAuth(true);
      return;
    }
    setEnrolling(true);
    try {
      await enrollBelajarCourse(token, course.id);
      await loadCourse();
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Memuat ruang belajar video...
      </div>
    );
  }

  if (error || !course || !activeEntry) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Ruang Belajar Tidak Tersedia</h1>
        <p className="mt-2 text-sm text-slate-600">{error || "Belum ada materi video."}</p>
        <Link
          to="/belajar"
          className="mt-5 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          Kembali ke Katalog Belajar
        </Link>
      </div>
    );
  }

  const lesson = activeEntry.lesson;
  const embed = lesson.isUnlocked ? parseSafeVideoEmbed(lesson.videoUrl) : null;
  const waDigits = (settings.whatsappNumber || "6282321632097").replace(/\D/g, "");
  const certificateCode = course.enrollment?.certificateCode || "";
  const isCourseCompleted =
    course.hasFullAccess &&
    (course.progressPercent === 100 ||
      Boolean(course.enrollment?.completedAt || certificateCode));

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Focused Classroom Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            to={`/belajar/${course.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:px-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Detail Kelas</span>
          </Link>
          <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
            {course.title}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <span className="rounded-md bg-brand-50 px-2 py-1 font-mono text-[11px] font-semibold text-brand-800 tabular-nums sm:hidden">
            {course.progressPercent}%
          </span>

          <div className="hidden items-center gap-2.5 sm:flex">
            <progress
              value={course.progressPercent}
              max={100}
              aria-label="Progres belajar kelas"
              className="h-2 w-24 overflow-hidden rounded-full md:w-28 [&::-moz-progress-bar]:bg-brand-700 [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-brand-700 [&::-webkit-progress-value]:transition-all"
            />
            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
              {course.progressPercent}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:px-3"
            aria-label="Tampilkan atau sembunyikan daftar materi"
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Materi</span>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums sm:hidden">
              {activeIndex + 1}/{flatLessons.length}
            </span>
          </button>
        </div>
      </header>

      {/* Split Workspace */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left: Video Player & Workspace Tabs */}
        <main className="min-w-0 flex-1 bg-slate-50">
          {/* Responsive 16:9 Stage (non-clipping height for locked & placeholder views on mobile/tablet) */}
          <div className="bg-brand-950">
            <div className="mx-auto max-w-5xl">
              {!lesson.isUnlocked ? (
                <div className="flex min-h-[270px] w-full flex-col items-center justify-center px-5 py-10 text-center text-white sm:min-h-[340px] sm:px-8 lg:aspect-video lg:py-8">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 sm:h-12 sm:w-12">
                    <Lock className="h-5 w-5 text-emerald-300 sm:h-6 sm:w-6" aria-hidden="true" />
                  </div>
                  <h2 className="mt-3.5 text-lg font-bold sm:mt-4 sm:text-xl">
                    Materi Ini Masih Terkunci
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {course.price <= 0
                      ? "Daftar gratis untuk membuka seluruh video, lampiran source code, dan klaim sertifikat."
                      : `Akses penuh seluruh ${course.lessonCount} video tersedia setelah pendaftaran (${formatRupiah(
                          course.price
                        )}) dikonfirmasi admin.`}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {course.enrollment?.accessStatus === "menunggu_konfirmasi" ? (
                      <a
                        href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                          `Halo Admin ARIDEV, mohon aktivasi akses kelas video *${course.title}* atas nama ${
                            student?.fullName ?? "-"
                          } (${student?.email ?? "-"}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-brand-950 hover:bg-emerald-400"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Konfirmasi via WhatsApp</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={enrolling}
                        onClick={() => void handleEnrollFromPlayer()}
                        className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-brand-950 hover:bg-emerald-400 disabled:opacity-60"
                      >
                        {enrolling
                          ? "Memproses..."
                          : course.price <= 0
                          ? "Buka Akses Gratis"
                          : "Daftar Kelas Sekarang"}
                      </button>
                    )}
                  </div>
                </div>
              ) : embed ? (
                <ProtectedVideoPlayer
                  lessonId={lesson.id}
                  title={lesson.title}
                  embed={embed}
                  watermarkName={student?.fullName}
                  watermarkEmail={student?.email}
                />
              ) : (
                <div className="relative flex min-h-[260px] w-full items-center justify-center overflow-hidden sm:min-h-[340px] lg:aspect-video">
                  <img
                    src={
                      isSafeDisplayUrl(course.thumbnail)
                        ? course.thumbnail
                        : "/assets/belajar/vibe-coding.jpg"
                    }
                    alt={lesson.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                  <div className="relative z-10 flex w-full flex-col items-center justify-center bg-gradient-to-t from-brand-950/95 via-brand-950/65 to-brand-950/45 px-5 py-8 text-center text-white sm:px-8">
                    <p className="text-xs font-medium text-emerald-300">
                      {activeEntry.chapterTitle} · {lesson.durationLabel}
                    </p>
                    <h2 className="mt-2 max-w-2xl text-lg font-bold sm:text-2xl">
                      {lesson.title}
                    </h2>
                    <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-slate-300 sm:mt-3 sm:text-sm">
                      Tautan video YouTube / Vimeo / MP4 untuk materi ini belum
                      ditambahkan. Pelajari ringkasan materi di bawah atau tambahkan
                      URL video melalui Admin → LMS Kelas Video.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Below Video Controls & Content */}
          <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-6">
            <div className="flex flex-col gap-3.5 border-b border-slate-200 pb-5 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">
                  Materi {activeIndex + 1}/{flatLessons.length} · {activeEntry.chapterTitle} ·{" "}
                  {lesson.durationLabel}
                </p>
                <h1 className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {lesson.title}
                </h1>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                <button
                  type="button"
                  disabled={!prevEntry}
                  onClick={() => prevEntry && selectLesson(prevEntry.lesson.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={togglingComplete || !lesson.isUnlocked}
                  onClick={() => void handleToggleComplete()}
                  className={`order-first col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 sm:order-none sm:col-span-1 sm:py-2 ${
                    lesson.isCompleted
                      ? "border border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100"
                      : "bg-brand-700 text-white hover:bg-brand-800"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {lesson.isCompleted ? "Sudah Selesai" : "Tandai Selesai"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!nextEntry}
                  onClick={() => nextEntry && selectLesson(nextEntry.lesson.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Quick Mobile & Tablet Curriculum Trigger Bar */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 lg:hidden">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">Daftar Materi &amp; Bab</p>
                <p className="truncate text-[11px] text-slate-500 tabular-nums">
                  {course.completedLessons} / {course.lessonCount} selesai ({course.progressPercent}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pilih Materi</span>
              </button>
            </div>

            {reviewToast && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{reviewToast}</span>
              </div>
            )}

            {isCourseCompleted && !myReview && (
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Award className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Selamat! Kelas Selesai 100% — Bagikan Ulasan Anda
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Ceritakan pengalaman belajar Anda untuk membantu peserta lain memilih kelas ini.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {certificateCode && (
                    <button
                      type="button"
                      onClick={() => setShowCertModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Award className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                      <span>Lihat Sertifikat</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                    <span>Beri Ulasan Kelas</span>
                  </button>
                </div>
              </div>
            )}

            {/* Workspace Tabs (Single-row horizontal scroll on mobile/tablet) */}
            <div
              role="tablist"
              aria-label="Panel materi"
              className="-mx-4 mt-4 flex flex-nowrap gap-1 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:mt-5 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {[
                { id: "summary" as PlayerTab, label: "Ringkasan", icon: Play },
                { id: "resources" as PlayerTab, label: "Source Code & Aset", icon: FileCode2 },
                { id: "notes" as PlayerTab, label: "Catatan Pribadi", icon: StickyNote },
                { id: "discussion" as PlayerTab, label: "Diskusi", icon: MessageSquare },
                {
                  id: "reviews" as PlayerTab,
                  label:
                    reviewStats.total > 0
                      ? `Ulasan (${reviewStats.total})`
                      : "Ulasan Kelas",
                  icon: Star,
                },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 ${
                    activeTab === id
                      ? "border-brand-700 text-brand-800"
                      : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="py-6">
              {activeTab === "summary" && (
                <div className="max-w-3xl space-y-3">
                  <p className="text-sm leading-relaxed text-slate-700">
                    {lesson.summary ||
                      "Belum ada ringkasan tertulis untuk materi ini. Gunakan tab Catatan Pribadi untuk menyimpan poin penting Anda."}
                  </p>
                </div>
              )}

              {activeTab === "resources" && (
                <div className="space-y-3">
                  {!lesson.isUnlocked ? (
                    <p className="text-sm text-slate-600">
                      Source code dan aset pendukung hanya tersedia setelah materi ini
                      terbuka.
                    </p>
                  ) : lesson.resources.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      Belum ada lampiran source code atau file pendukung pada materi ini.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                      {lesson.resources.map((res) =>
                        isSafeDisplayUrl(res.url) ? (
                          <li key={`${res.title}-${res.url}`}>
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                            >
                              <span>{res.title}</span>
                              <ExternalLink
                                className="h-4 w-4 shrink-0 text-brand-700"
                                aria-hidden="true"
                              />
                            </a>
                          </li>
                        ) : null
                      )}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "notes" && (
                <div className="max-w-2xl space-y-3">
                  {!student ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <p className="text-sm text-slate-700">
                        Masuk ke akun siswa untuk menyimpan catatan pribadi pada setiap
                        video.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAuth(true)}
                        className="mt-3 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                      >
                        Masuk / Daftar Akun
                      </button>
                    </div>
                  ) : (
                    <>
                      <textarea
                        rows={5}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Tulis ringkasan, timestamp penting, atau ide proyek dari materi ini..."
                        className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                      />
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={savingNote}
                          onClick={() => void handleSaveNote()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{savingNote ? "Menyimpan..." : "Simpan Catatan"}</span>
                        </button>
                        {noteStatus && (
                          <span className="text-xs font-medium text-brand-700">
                            {noteStatus}
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === "discussion" && (
                <div className="max-w-2xl space-y-5">
                  <form onSubmit={handlePostDiscussion} className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={discDraft}
                      onChange={(e) => setDiscDraft(e.target.value)}
                      placeholder={
                        student
                          ? "Tanyakan kendala praktik atau bagian video yang ingin dijelaskan..."
                          : "Masuk akun siswa untuk mengirim pertanyaan ke mentor"
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                    />
                    {discError && (
                      <p role="alert" className="text-xs font-medium text-red-700">
                        {discError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={postingDisc}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{postingDisc ? "Mengirim..." : "Kirim Pertanyaan"}</span>
                    </button>
                  </form>

                  {loadingDisc ? (
                    <p className="text-xs text-slate-500">Memuat diskusi...</p>
                  ) : discussions.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Belum ada pertanyaan pada materi ini. Jadilah yang pertama
                      berdiskusi.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {discussions.map((d) => (
                        <li
                          key={d.id}
                          className={`rounded-xl border p-4 ${
                            d.authorType === "mentor"
                              ? "border-brand-200 bg-brand-50/50"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-slate-900">
                              {d.authorName}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span
                              className={
                                d.authorType === "mentor"
                                  ? "font-semibold text-brand-700"
                                  : "text-slate-500"
                              }
                            >
                              {d.authorType === "mentor" ? "Mentor" : "Siswa"}
                            </span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
                            {d.body}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "reviews" && (
                <div className="max-w-3xl space-y-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    {!student || !token ? (
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Bagikan Ulasan Anda
                          </h3>
                          <p className="mt-1 text-xs text-slate-600">
                            Masuk ke akun siswa dan selesaikan 100% materi kelas untuk menulis ulasan terverifikasi.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAuth(true)}
                          className="shrink-0 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                        >
                          Masuk / Daftar Akun
                        </button>
                      </div>
                    ) : !isCourseCompleted ? (
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                          <Lock className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Ulasan Terbuka Setelah Kelas Selesai 100%
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            Progres Anda saat ini{" "}
                            <strong className="text-slate-900 tabular-nums">
                              {course.completedLessons}/{course.lessonCount} materi ({course.progressPercent}%)
                            </strong>
                            . Tandai seluruh materi selesai untuk membuka form ulasan lulusan &amp; sertifikat kelulusan.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              {myReview ? "Ulasan Anda untuk Kelas Ini" : "Tulis Ulasan Lulusan"}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {myReview
                                ? myReview.isPublished
                                  ? "Ulasan Anda telah dipilih admin dan tampil di halaman publik."
                                  : "Ulasan Anda sudah tersimpan dan menunggu persetujuan admin untuk dipublikasikan."
                                : "Ulasan terpilih oleh admin akan dipublikasikan di halaman kelas."}
                            </p>
                          </div>
                          {myReview && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                myReview.isPublished
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {myReview.isPublished
                                  ? "Dipublikasikan Publik"
                                  : "Menunggu Kurasi Admin"}
                              </span>
                            </span>
                          )}
                        </div>
                        <CourseReviewForm
                          token={token}
                          courseId={course.id}
                          courseTitle={course.title}
                          existingReview={myReview}
                          onSaved={(saved, message) => {
                            setMyReview(saved);
                            setReviewToast(message);
                            setTimeout(() => setReviewToast(null), 4000);
                            void loadCourseReviews(course.id);
                          }}
                          onDeleted={() => {
                            setMyReview(null);
                            setReviewToast("Ulasan Anda telah dihapus.");
                            setTimeout(() => setReviewToast(null), 4000);
                            void loadCourseReviews(course.id);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Published Reviews List */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        Ulasan Lulusan Lainnya
                      </h3>
                      {reviewStats.total > 0 && (
                        <div className="inline-flex items-center gap-2 text-xs text-slate-600">
                          <StarRatingDisplay rating={reviewStats.average} size="sm" />
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {reviewStats.average.toFixed(1)}
                          </span>
                          <span>({reviewStats.total} ulasan)</span>
                        </div>
                      )}
                    </div>

                    {courseReviews.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                        Belum ada ulasan yang ditampilkan untuk kelas ini. Jadilah lulusan pertama yang memberikan ulasan!
                      </div>
                    ) : (
                      <ul className="space-y-3">
                        {courseReviews.map((rev) => (
                          <li
                            key={rev.id}
                            className="rounded-2xl border border-slate-200 bg-white p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                {rev.studentAvatarUrl && isSafeDisplayUrl(rev.studentAvatarUrl) ? (
                                  <img
                                    src={rev.studentAvatarUrl}
                                    alt={rev.studentName}
                                    referrerPolicy="no-referrer"
                                    className="h-8 w-8 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
                                    {rev.studentName.slice(0, 1).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <p className="text-xs font-bold text-slate-900">
                                    {rev.studentName}
                                  </p>
                                  <div className="mt-0.5 flex items-center gap-2">
                                    <StarRatingDisplay rating={rev.rating} size="xs" />
                                    <span className="text-[11px] font-medium text-emerald-700">
                                      Lulusan Terverifikasi
                                    </span>
                                  </div>
                                </div>
                              </div>
                              {rev.updatedAt && (
                                <span className="text-[11px] text-slate-400">
                                  {new Date(rev.updatedAt).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                            <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                              {rev.comment}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Right Sticky Curriculum Sidebar on Desktop / Slide-Over Drawer on Mobile & Tablet */}
        {sidebarOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
            />
            <aside className="fixed inset-y-0 right-0 z-50 flex w-[88vw] max-w-sm shrink-0 flex-col border-l border-slate-200 bg-white shadow-2xl lg:sticky lg:top-[57px] lg:z-auto lg:h-[calc(100vh-57px)] lg:w-80 lg:shadow-none xl:w-96">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">Kurikulum Materi</p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {course.completedLessons} / {course.lessonCount} materi selesai (
                    {course.progressPercent}%)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Tutup daftar materi"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

            <div className="flex-1 divide-y divide-slate-200 overflow-y-auto">
              {course.chapters.map((ch) => {
                const isOpen = openChapters.includes(ch.id);
                const doneInChapter = ch.lessons.filter((l) => l.isCompleted).length;
                return (
                  <div key={ch.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenChapters((prev) =>
                          prev.includes(ch.id)
                            ? prev.filter((id) => id !== ch.id)
                            : [...prev, ch.id]
                        )
                      }
                      className="flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {ch.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          {doneInChapter} / {ch.lessons.length} selesai
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>

                    {isOpen && (
                      <ul className="bg-slate-50/60 pb-2">
                        {ch.lessons.map((item) => {
                          const isCurrent = item.id === lesson.id;
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                onClick={() => selectLesson(item.id)}
                                className={`flex w-full items-start gap-2.5 px-5 py-2.5 text-left text-xs transition-colors ${
                                  isCurrent
                                    ? "bg-brand-50 font-semibold text-brand-900"
                                    : "text-slate-700 hover:bg-slate-100"
                                }`}
                              >
                                {item.isCompleted ? (
                                  <CheckCircle2
                                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                                    aria-hidden="true"
                                  />
                                ) : item.isUnlocked ? (
                                  <Play
                                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                      isCurrent ? "text-brand-700" : "text-slate-400"
                                    }`}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Lock
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                                    aria-hidden="true"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="leading-snug">{item.title}</p>
                                  <p className="mt-0.5 text-[11px] font-normal text-slate-500 tabular-nums">
                                    {item.durationLabel}
                                    {item.isFreePreview && !course.hasFullAccess
                                      ? " · Preview"
                                      : ""}
                                  </p>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Certificate & Review Unlock Area */}
            <div className="space-y-2 border-t border-slate-200 p-4">
              {certificateCode ? (
                <button
                  type="button"
                  onClick={() => setShowCertModal(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-950 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-brand-900"
                >
                  <Award className="h-4 w-4" aria-hidden="true" />
                  <span>Lihat Sertifikat Kelulusan</span>
                </button>
              ) : (
                <div className="flex items-center gap-2.5 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600">
                  <Award className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>Selesaikan 100% materi untuk membuka sertifikat.</span>
                </div>
              )}

              {isCourseCompleted && (
                <button
                  type="button"
                  onClick={() => {
                    if (!token || !student) {
                      setShowAuth(true);
                    } else {
                      setShowReviewModal(true);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                  <span>
                    {myReview ? `Edit Ulasan Saya (${myReview.rating}/5)` : "Beri Ulasan Kelas"}
                  </span>
                </button>
              )}
            </div>
          </aside>
          </>
        )}
      </div>

      {/* Auth Modal */}
      {showAuth && !student && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowAuth(false)}
        >
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <BelajarAuthForm
              onSuccess={() => {
                setShowAuth(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Certificate Modal */}
      {showCertModal && certificateCode && (
        <CertificatePreviewModal
          data={{
            studentName: student?.fullName || "Peserta",
            courseTitle: course.title,
            certificateCode,
            completedAt: undefined,
          }}
          hasReviewed={Boolean(myReview)}
          onOpenReview={
            isCourseCompleted && token
              ? () => {
                  setShowCertModal(false);
                  setShowReviewModal(true);
                }
              : undefined
          }
          onClose={() => {
            setShowCertModal(false);
            if (justCompletedCourse && !myReview && token) {
              setJustCompletedCourse(false);
              setShowReviewModal(true);
            }
          }}
        />
      )}

      {/* Course Completion Review Modal */}
      {showReviewModal && token && (
        <CourseReviewModal
          token={token}
          courseId={course.id}
          courseTitle={course.title}
          existingReview={myReview}
          isJustCompleted={justCompletedCourse || isCourseCompleted}
          onSaved={(saved, message) => {
            setMyReview(saved);
            setShowReviewModal(false);
            setJustCompletedCourse(false);
            setReviewToast(message);
            setActiveTab("reviews");
            setTimeout(() => setReviewToast(null), 4000);
            void loadCourseReviews(course.id);
          }}
          onDeleted={() => {
            setMyReview(null);
            setShowReviewModal(false);
            setReviewToast("Ulasan Anda telah dihapus.");
            setTimeout(() => setReviewToast(null), 4000);
            void loadCourseReviews(course.id);
          }}
          onClose={() => setShowReviewModal(false)}
        />
      )}
    </div>
  );
}
