import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  MessageCircle,
  Play,
  Star,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BelajarAuthForm } from "../components/belajar/BelajarAuthForm";
import {
  CourseReviewForm,
  StarRatingDisplay,
} from "../components/belajar/CourseReviewModal";
import { BelajarDetailSkeleton } from "../components/shared/Skeleton";
import { SocialShareBar } from "../components/shared/SocialShareBar";
import { useBelajarAuth } from "../context/BelajarAuthContext";
import { useSiteData } from "../context/SiteDataContext";
import {
  enrollBelajarCourse,
  fetchBelajarCourseBySlug,
  fetchBelajarCourseReviews,
  isSafeDisplayUrl,
  parseSafeVideoEmbed,
  type BelajarCourseDetail,
  type BelajarCourseReview,
} from "../lib/belajarApi";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { formatRupiah } from "../lib/utils";

export function BelajarDetailPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { token, student } = useBelajarAuth();
  const { settings } = useSiteData();

  const [course, setCourse] = useState<BelajarCourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openChapterIds, setOpenChapterIds] = useState<string[]>([]);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<BelajarCourseReview[]>([]);
  const [reviewStats, setReviewStats] = useState<{ average: number; total: number }>({
    average: 0,
    total: 0,
  });
  const [myReview, setMyReview] = useState<BelajarCourseReview | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  usePageSeo({
    title: course ? `${course.title} | Belajar Mandiri` : "Detail Kelas Video",
    description:
      course?.subtitle ||
      course?.description ||
      "Detail kurikulum video, materi preview, tools, dan sertifikat kelas online mandiri Tekunara.",
    canonicalPath: `/belajar/${slug}`,
    imageUrl: course?.thumbnail || undefined,
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Belajar", path: "/belajar" },
      { name: course?.title || "Detail Kelas", path: `/belajar/${slug}` },
    ]),
  });

  const loadReviews = useCallback(async (courseId: string) => {
    try {
      const rev = await fetchBelajarCourseReviews(courseId);
      setReviews(rev.items);
      setReviewStats({
        average: rev.averageRating,
        total: rev.totalCount,
      });
      setMyReview(rev.myReview);
    } catch {
      // Keep non-blocking
    }
  }, []);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBelajarCourseBySlug(slug, token);
      setCourse(res.item);
      setOpenChapterIds((prev) =>
        prev.length > 0 ? prev : res.item.chapters.map((c) => c.id)
      );
      void loadReviews(res.item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kelas tidak ditemukan.");
    } finally {
      setLoading(false);
    }
  }, [slug, token, loadReviews]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  function toggleChapter(id: string) {
    setOpenChapterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleEnroll() {
    if (!course) return;
    if (!token || !student) {
      setShowAuthModal(true);
      return;
    }
    setEnrolling(true);
    setEnrollError(null);
    setEnrollMessage(null);
    try {
      const res = await enrollBelajarCourse(token, course.id);
      setEnrollMessage(res.message);
      await loadCourse();
      if (res.accessStatus === "aktif") {
        navigate(`/belajar/${course.slug}/play`);
      } else if (res.paymentId) {
        navigate(`/belajar/dashboard?tab=pembayaran&upload=${encodeURIComponent(res.paymentId)}`);
      }
    } catch (err) {
      setEnrollError(err instanceof Error ? err.message : "Gagal mendaftar kelas.");
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) {
    return <BelajarDetailSkeleton />;
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Kelas Tidak Ditemukan</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link
          to="/belajar"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Katalog Belajar</span>
        </Link>
      </div>
    );
  }

  const trailer = parseSafeVideoEmbed(course.trailerUrl);
  const waDigits = (settings.whatsappNumber || "6282321632097").replace(/\D/g, "");
  const isEnrolledActive = course.enrollment?.accessStatus === "aktif";
  const isPending = course.enrollment?.accessStatus === "menunggu_konfirmasi";
  const isCompletedGraduate =
    isEnrolledActive &&
    (course.progressPercent === 100 ||
      Boolean(course.enrollment?.completedAt || course.enrollment?.certificateCode));

  return (
    <div className="bg-slate-50 pb-16">
      {/* Header Banner */}
      <section className="bg-brand-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <Link
            to="/belajar"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Katalog Kelas</span>
          </Link>

          <div className="mt-5 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 text-xs text-brand-400">
                <span>{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{course.level}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {course.chapterCount} Bab · {course.lessonCount} Materi
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {course.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                {course.subtitle}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="h-4 w-4 text-brand-400" aria-hidden="true" />
                  {course.totalDurationLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-brand-400" aria-hidden="true" />
                  Sertifikat Kelulusan
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <BookOpen className="h-4 w-4 text-brand-400" aria-hidden="true" />
                  {course.previewCount} Video Preview Gratis
                </span>
                {reviewStats.total > 0 && (
                  <a
                    href="#ulasan-kelas"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-semibold text-amber-300 hover:bg-white/15"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                    <span className="font-mono tabular-nums">
                      {reviewStats.average.toFixed(1)}
                    </span>
                    <span className="text-slate-200">({reviewStats.total} ulasan)</span>
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              {trailer?.kind === "iframe" ? (
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900">
                  <iframe
                    src={trailer.src}
                    title={`Trailer ${course.title}`}
                    className="aspect-video w-full"
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : trailer?.kind === "video" ? (
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900">
                  <video src={trailer.src} controls className="aspect-video w-full" />
                </div>
              ) : (
                <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-white/15 bg-slate-900 lg:mr-0 lg:ml-auto">
                  <Link
                    to={`/belajar/${course.slug}/play`}
                    className="group relative block aspect-square w-full"
                  >
                    <img
                      src={
                        isSafeDisplayUrl(course.thumbnail)
                          ? course.thumbnail
                          : "/assets/belajar/vibe-coding.jpg"
                      }
                      alt={course.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35 transition-colors group-hover:bg-black/45">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand-950 shadow-lg">
                        <Play className="ml-0.5 h-6 w-6" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Enroll Sidebar */}
      <div className="mx-auto mt-8 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-8 lg:col-span-8">
          {/* Description & Outcomes */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Tentang Kelas Ini</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              {course.description}
            </p>

            {course.outcomes.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-bold text-slate-900">
                  Yang Akan Anda Pelajari
                </h3>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {course.outcomes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-700"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {course.tools.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-900">Tools yang Digunakan</h3>
                <p className="mt-2 text-sm text-slate-600">
                  {course.tools.join("  ·  ")}
                </p>
              </div>
            )}
          </section>

          {/* Curriculum Accordion */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Kurikulum Kelas</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {course.chapterCount} bab · {course.lessonCount} video ·{" "}
                {course.totalDurationLabel}
              </p>
            </div>

            <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
              {course.chapters.map((chapter) => {
                const isOpen = openChapterIds.includes(chapter.id);
                return (
                  <div key={chapter.id}>
                    <button
                      type="button"
                      onClick={() => toggleChapter(chapter.id)}
                      className="flex w-full items-center justify-between gap-3 py-4 text-left"
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-slate-900">
                          {chapter.title}
                        </span>
                        <span className="ml-2 text-xs text-slate-500 tabular-nums">
                          {chapter.lessons.length} materi
                        </span>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                    </button>

                    {isOpen && (
                      <ul className="space-y-1 pb-4">
                        {chapter.lessons.map((lesson) => (
                          <li key={lesson.id}>
                            <Link
                              to={`/belajar/${course.slug}/play?lesson=${encodeURIComponent(
                                lesson.id
                              )}`}
                              className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-slate-50"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                {lesson.isCompleted ? (
                                  <CheckCircle2
                                    className="h-4 w-4 shrink-0 text-brand-700"
                                    aria-hidden="true"
                                  />
                                ) : lesson.isUnlocked ? (
                                  <Play
                                    className="h-4 w-4 shrink-0 text-brand-700"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Lock
                                    className="h-4 w-4 shrink-0 text-slate-400"
                                    aria-hidden="true"
                                  />
                                )}
                                <span
                                  className={`truncate ${
                                    lesson.isUnlocked
                                      ? "text-slate-800"
                                      : "text-slate-500"
                                  }`}
                                >
                                  {lesson.title}
                                </span>
                              </span>

                              <span className="flex shrink-0 items-center gap-2 text-xs text-slate-500 tabular-nums">
                                {lesson.isFreePreview && !isEnrolledActive && (
                                  <span className="font-semibold text-brand-700">
                                    Preview
                                  </span>
                                )}
                                <span>{lesson.durationLabel}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Mentor Info */}
          {course.instructorName && (
            <section className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6">
              {isSafeDisplayUrl(course.instructorPhoto) && (
                <img
                  src={course.instructorPhoto}
                  alt={course.instructorName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover"
                />
              )}
              <div>
                <p className="text-xs text-slate-500">Mentor Kelas</p>
                <p className="text-base font-bold text-slate-900">
                  {course.instructorName}
                </p>
                {course.instructorRole && (
                  <p className="text-xs text-slate-600">{course.instructorRole}</p>
                )}
              </div>
            </section>
          )}

          {/* Course Graduate Reviews */}
          <section
            id="ulasan-kelas"
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Ulasan Lulusan Terpilih
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ulasan terverifikasi dari lulusan kelas yang telah dikurasi dan dipublikasikan oleh admin.
                </p>
              </div>
              {isCompletedGraduate && token && (
                <div className="flex flex-wrap items-center gap-2">
                  {myReview && (
                    <span
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        myReview.isPublished
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {myReview.isPublished
                        ? "Ulasan Anda: Publik"
                        : "Ulasan Anda: Menunggu Kurasi Admin"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowReviewForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    <span>
                      {showReviewForm
                        ? "Tutup Form"
                        : myReview
                        ? "Ubah Ulasan Saya"
                        : "Tulis Ulasan"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {reviewFeedback && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{reviewFeedback}</span>
              </div>
            )}

            {showReviewForm && isCompletedGraduate && token && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                <CourseReviewForm
                  token={token}
                  courseId={course.id}
                  courseTitle={course.title}
                  existingReview={myReview}
                  onSaved={(saved, message) => {
                    setMyReview(saved);
                    setShowReviewForm(false);
                    setReviewFeedback(message);
                    setTimeout(() => setReviewFeedback(null), 4000);
                    void loadReviews(course.id);
                  }}
                  onDeleted={() => {
                    setMyReview(null);
                    setShowReviewForm(false);
                    setReviewFeedback("Ulasan Anda telah dihapus.");
                    setTimeout(() => setReviewFeedback(null), 4000);
                    void loadReviews(course.id);
                  }}
                  onCancel={() => setShowReviewForm(false)}
                />
              </div>
            )}

            {reviewStats.total > 0 && (
              <div className="mt-5 grid gap-5 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-12 sm:items-center">
                <div className="text-center sm:col-span-4 sm:border-r sm:border-slate-200 sm:pr-4">
                  <p className="font-mono text-4xl font-extrabold text-slate-900 tabular-nums">
                    {reviewStats.average.toFixed(1)}
                  </p>
                  <div className="mt-1.5 flex justify-center">
                    <StarRatingDisplay rating={reviewStats.average} size="md" />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    Dari {reviewStats.total} ulasan lulusan
                  </p>
                </div>
                <div className="space-y-1.5 sm:col-span-8">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviews.filter((r) => r.rating === star).length;
                    const pct = reviewStats.total > 0 ? Math.round((count / reviewStats.total) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2.5 text-xs">
                        <span className="w-8 shrink-0 font-mono font-semibold text-slate-700 tabular-nums">
                          {star}★
                        </span>
                        <progress
                          value={pct}
                          max={100}
                          aria-label={`${star} bintang: ${pct}%`}
                          className="h-2 flex-1 overflow-hidden rounded-full [&::-moz-progress-bar]:bg-amber-400 [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-amber-400"
                        />
                        <span className="w-9 shrink-0 text-right font-mono text-[11px] text-slate-500 tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {reviews.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                Belum ada ulasan lulusan untuk kelas ini. Selesaikan 100% materi untuk menjadi yang pertama mengulas!
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {reviews.map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {rev.studentAvatarUrl && isSafeDisplayUrl(rev.studentAvatarUrl) ? (
                          <img
                            src={rev.studentAvatarUrl}
                            alt={rev.studentName}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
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
          </section>
        </div>

        {/* Sticky Sidebar CTA */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-xs text-slate-500">Biaya Akses Selamanya</p>
              <p
                className={`mt-1 font-mono text-3xl font-extrabold tabular-nums ${
                  course.price <= 0 ? "text-brand-700" : "text-slate-900"
                }`}
              >
                {course.price <= 0 ? "Gratis" : formatRupiah(course.price)}
              </p>

              {isEnrolledActive && (
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 tabular-nums">
                    <span>Progres belajar</span>
                    <span>{course.progressPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-700"
                      style={{ width: `${course.progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {enrollMessage && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                  {enrollMessage}
                </div>
              )}

              {enrollError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
                >
                  {enrollError}
                </div>
              )}

              <div className="mt-5 space-y-2.5">
                {isEnrolledActive ? (
                  <Link
                    to={`/belajar/${course.slug}/play`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-800"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Lanjut Belajar</span>
                  </Link>
                ) : isPending ? (
                  <>
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      Pendaftaran Anda berstatus <strong>Menunggu Konfirmasi</strong>.
                      Upload bukti pembayaran di Dashboard Siswa agar admin dapat memverifikasi dan membuka seluruh video.
                    </div>
                    <Link
                      to="/belajar/dashboard?tab=pembayaran"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-800"
                    >
                      <span>Upload Bukti di Dashboard</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <a
                      href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                        `Halo Admin Tekunara, saya sudah mendaftar kelas video *${course.title}* (${formatRupiah(
                          course.price
                        )}). Nama: ${student?.fullName ?? "-"} (${student?.email ?? "-"}). Mohon konfirmasi aktivasi akses kelas.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Tanya Admin via WhatsApp</span>
                    </a>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={enrolling}
                    onClick={() => void handleEnroll()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                  >
                    <span>
                      {enrolling
                        ? "Memproses..."
                        : course.price <= 0
                        ? "Mulai Belajar Gratis"
                        : "Daftar Kelas Ini"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                <Link
                  to={`/belajar/${course.slug}/play`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Play className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                  <span>Buka Ruang Video (Preview Gratis)</span>
                </Link>
              </div>

              <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <li className="tabular-nums">• {course.lessonCount} materi video terstruktur</li>
                <li>• Catatan pribadi &amp; diskusi Q&amp;A tiap video</li>
                <li>• Lampiran source code / checklist materi</li>
                <li>• Sertifikat kelulusan otomatis saat 100%</li>
              </ul>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <SocialShareBar
                  label="Bagikan Kelas Ini"
                  title={course.title}
                  description={course.subtitle || course.description}
                  path={`/belajar/${course.slug}`}
                  compact
                />
              </div>
            </div>

            {showAuthModal && !student && (
              <BelajarAuthForm
                compact
                defaultMode="register"
                onSuccess={() => {
                  setShowAuthModal(false);
                }}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
