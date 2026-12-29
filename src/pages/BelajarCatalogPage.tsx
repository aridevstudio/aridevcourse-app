import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, Play, Search, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { StarRatingDisplay } from "../components/belajar/CourseReviewModal";
import {
  CourseCardSkeleton,
  HeroSpotlightSkeleton,
  Skeleton,
} from "../components/shared/Skeleton";
import { useBelajarAuth } from "../context/BelajarAuthContext";
import {
  fetchBelajarCourses,
  fetchPublishedBelajarReviews,
  isSafeDisplayUrl,
  type BelajarCourseReview,
  type BelajarCourseSummary,
} from "../lib/belajarApi";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { formatRupiah } from "../lib/utils";

function CourseThumbnail({
  src,
  alt,
  title,
}: {
  src: string;
  alt: string;
  title: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const safe = !failed && isSafeDisplayUrl(src) ? src : "";

  useEffect(() => {
    setFailed(false);
    setLoaded(Boolean(imgRef.current?.complete && imgRef.current.naturalWidth > 0));
  }, [src]);

  if (!safe) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center bg-gradient-to-br from-brand-950 via-brand-900 to-slate-900 p-4 text-center text-white">
        <BookOpen className="h-7 w-7 text-emerald-300" aria-hidden="true" />
        <p className="mt-2 line-clamp-2 text-xs font-semibold text-slate-200">
          {title}
        </p>
      </div>
    );
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
      {!loaded && (
        <Skeleton className="pointer-events-none absolute inset-0 h-full w-full rounded-none" />
      )}
      <img
        ref={imgRef}
        src={safe}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setFailed(true);
          setLoaded(true);
        }}
        className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-[1.03] ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

export function BelajarCatalogPage() {
  usePageSeo({
    title: "Belajar Mandiri | Kelas Video LMS ARIDEV STUDIO CREATIVE",
    description:
      "Katalog kelas video belajar mandiri seperti Vibe Coding, Full-Stack Web, UI/UX Figma, dan Digital Marketing. Lengkap dengan modul video, source code, catatan belajar, diskusi mentor, dan sertifikat.",
    canonicalPath: "/belajar",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Belajar Mandiri (LMS)", path: "/belajar" },
    ]),
  });

  const { student } = useBelajarAuth();
  const [courses, setCourses] = useState<BelajarCourseSummary[]>([]);
  const [curatedReviews, setCuratedReviews] = useState<BelajarCourseReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [priceFilter, setPriceFilter] = useState<"semua" | "gratis" | "berbayar">(
    "semua"
  );
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchBelajarCourses(), fetchPublishedBelajarReviews(6)])
      .then(([res, revRes]) => {
        if (active) {
          setCourses(res.items);
          setCuratedReviews(revRes.items);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat kelas video.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    for (const c of courses) {
      if (c.category) set.add(c.category);
    }
    return Array.from(set);
  }, [courses]);

  const featured = useMemo(
    () => courses.find((c) => c.isFeatured) ?? courses[0] ?? null,
    [courses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (categoryFilter !== "Semua" && c.category !== categoryFilter) return false;
      if (priceFilter === "gratis" && c.price > 0) return false;
      if (priceFilter === "berbayar" && c.price <= 0) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.subtitle.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [courses, categoryFilter, priceFilter, query]);

  return (
    <div className="bg-slate-50 pb-16">
      {/* Hero with Featured Course Spotlight */}
      <section className="border-b border-slate-200 bg-brand-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-medium text-emerald-300">
                Kelas Video Mandiri · ARIDEV LMS
              </p>
              <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Pelajari Skill Digital Lewat Video &amp; Proyek Nyata
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                Belajar fleksibel kapan saja dengan kurikulum terstruktur per bab,
                source code pendukung, catatan belajar pribadi, diskusi bersama
                mentor, dan sertifikat kelulusan otomatis setelah seluruh materi
                selesai.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                {featured && (
                  <Link
                    to={`/belajar/${featured.slug}/play`}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-brand-950 transition-colors hover:bg-emerald-400"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Mulai Belajar Vibe Coding</span>
                  </Link>
                )}
                <Link
                  to="/belajar/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <span>{student ? `Kelas Saya (${student.fullName})` : "Kelas Saya"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {loading && !featured ? (
              <div className="lg:col-span-6">
                <HeroSpotlightSkeleton />
              </div>
            ) : featured ? (
              <div className="lg:col-span-6">
                <Link
                  to={`/belajar/${featured.slug}`}
                  className="group relative mx-auto flex aspect-square w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 lg:mr-0 lg:ml-auto"
                >
                  <img
                    src={
                      isSafeDisplayUrl(featured.thumbnail)
                        ? featured.thumbnail
                        : "/assets/belajar/vibe-coding.jpg"
                    }
                    alt={featured.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300">
                      <span>{featured.price <= 0 ? "Akses Gratis" : formatRupiah(featured.price)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{featured.lessonCount} Video</span>
                      <span aria-hidden="true">·</span>
                      <span>{featured.totalDurationLabel}</span>
                      {(featured.reviewCount ?? 0) > 0 && featured.averageRating && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                            <span className="font-mono tabular-nums">
                              {featured.averageRating.toFixed(1)}
                            </span>
                            <span>({featured.reviewCount})</span>
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white">
                      {featured.title}
                    </h2>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 group-hover:text-emerald-300">
                      <span>Lihat Kurikulum &amp; Preview</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Filters & Catalog Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Katalog Kelas Video
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {filtered.length} kelas tersedia · Bisa diakses bertahap lewat laptop
              maupun ponsel.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kelas video..."
              aria-label="Cari kelas video LMS"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
            />
          </div>
        </div>

        {/* Interactive Filter Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? "bg-brand-950 text-white"
                    : "bg-slate-200/70 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            {(
              [
                ["semua", "Semua"],
                ["gratis", "Gratis"],
                ["berbayar", "Berbayar"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPriceFilter(val)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  priceFilter === val
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="mt-8">
            <CourseCardSkeleton count={4} />
          </div>
        )}

        {error && !loading && (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
            Tidak ada kelas yang cocok dengan filter pencarian Anda.
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((course) => (
              <Link
                key={course.id}
                to={`/belajar/${course.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-brand-300"
              >
                <div className="overflow-hidden bg-slate-100">
                  <CourseThumbnail
                    src={course.thumbnail}
                    alt={course.title}
                    title={course.title}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span>{course.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.level}</span>
                    </div>

                    <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-brand-800">
                      {course.title}
                    </h3>

                    <p className="mt-2 text-xs text-slate-500 tabular-nums">
                      {course.lessonCount} materi · {course.totalDurationLabel}
                    </p>
                    {(course.reviewCount ?? 0) > 0 && course.averageRating && (
                      <div className="mt-2 inline-flex items-center gap-1 text-xs">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {course.averageRating.toFixed(1)}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          ({course.reviewCount} ulasan)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-3.5">
                    <div>
                      <p className="text-[11px] text-slate-500">Biaya Akses</p>
                      <p
                        className={`font-mono text-sm font-bold tabular-nums ${
                          course.price <= 0 ? "text-brand-700" : "text-slate-900"
                        }`}
                      >
                        {course.price <= 0 ? "Gratis" : formatRupiah(course.price)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                      <span>Detail</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && !error && curatedReviews.length > 0 && (
          <div className="mt-16 border-t border-slate-200 pt-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-brand-700">
                Testimoni Terkurasi
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Ulasan Pilihan Lulusan Kelas
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pengalaman nyata peserta yang telah menyelesaikan materi video dan dipilih admin untuk dipublikasikan.
              </p>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {curatedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <StarRatingDisplay rating={rev.rating} size="sm" />
                      <span className="text-[11px] font-medium text-emerald-700">
                        Lulusan Terverifikasi
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      “{rev.comment}”
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {rev.studentAvatarUrl && isSafeDisplayUrl(rev.studentAvatarUrl) ? (
                        <img
                          src={rev.studentAvatarUrl}
                          alt={rev.studentName}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
                          {rev.studentName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {rev.studentName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {rev.courseTitle || "Kelas Video"}
                        </p>
                      </div>
                    </div>

                    {rev.courseSlug && (
                      <Link
                        to={`/belajar/${rev.courseSlug}`}
                        className="shrink-0 text-[11px] font-semibold text-brand-700 hover:underline"
                      >
                        Lihat Kelas
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
