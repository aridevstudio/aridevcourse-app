import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  FolderKanban,
  Info,
  MapPin,
  Minus,
  Monitor,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CourseCard } from "../components/course/CourseCard";
import { ArtworkThumbnail } from "../components/shared/ArtworkThumbnail";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { PublicDetailSkeleton } from "../components/shared/Skeleton";
import { SocialShareBar } from "../components/shared/SocialShareBar";
import { useSiteData } from "../context/SiteDataContext";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { isSafeHttpUrl } from "../lib/urlSafety";
import { formatCourseLevel, formatRupiah } from "../lib/utils";
import { NotFoundPage } from "./NotFoundPage";

const DEFAULT_FACILITIES = [
  "Evaluasi & umpan balik langsung dari mentor setiap sesi",
  "Portofolio proyek praktik sesuai materi yang dipelajari",
  "Modul terstruktur & latihan terarah siap diulang",
  "Sesi diskusi & tanya jawab interaktif",
  "Pendampingan penyusunan proyek akhir",
  "Tersedia opsi Online interaktif atau Offline di Sukabumi",
];

export function CourseDetailPage() {
  const { courses, mentors, settings, isLoaded } = useSiteData();
  const { slug = "" } = useParams<{ slug: string }>();
  const location = useLocation();
  const isKursusRoute = location.pathname.startsWith("/kursus");
  const course = courses.find((c) => c.slug === slug);

  const supportsOnline = Boolean(
    course && (course.format.includes("Online") || course.format.includes("Hybrid"))
  );
  const supportsOffline = Boolean(course && course.format.includes("Offline"));

  const [selectedFormat, setSelectedFormat] = useState<"Online" | "Offline">(
    supportsOnline ? "Online" : "Offline"
  );
  const [activeLevelIdx, setActiveLevelIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    setSelectedFormat(supportsOnline ? "Online" : "Offline");
    setActiveLevelIdx(0);
    setOpenFaqIdx(0);
  }, [slug, supportsOnline]);

  // Derive Educourse-inspired level progression cards cleanly from actual curriculum
  const levelStages = useMemo(() => {
    if (!course) return [];
    const mods = course.curriculum;
    if (mods.length === 0) return [];
    const midpoint = Math.ceil(mods.length / 2);
    const firstBatch = mods.slice(0, midpoint);
    const secondBatch = mods.slice(midpoint);

    const stages = [
      {
        code: "Level 01",
        name: "Tahap Dasar (Starter)",
        focus:
          "Membangun fondasi pemahaman konsep inti dan kebiasaan praktik terarah dari awal.",
        modules: firstBatch,
        outcomes: course.learningOutcomes.slice(
          0,
          Math.max(1, Math.ceil(course.learningOutcomes.length / 2))
        ),
      },
    ];

    if (secondBatch.length > 0) {
      stages.push({
        code: "Level 02",
        name: "Tahap Penerapan & Proyek",
        focus:
          "Menggabungkan konsep menjadi karya nyata dan studi kasus portofolio siap tampil.",
        modules: secondBatch,
        outcomes: course.learningOutcomes.slice(
          Math.ceil(course.learningOutcomes.length / 2)
        ),
      });
    }

    return stages;
  }, [course]);

  const structuredData = useMemo(() => {
    if (!course) return undefined;
    const basePath = isKursusRoute ? "/kursus" : "/program";
    const baseLabel = isKursusRoute ? "Kursus" : "Program";
    const schemas: Record<string, unknown>[] = [
      buildBreadcrumbSchema([
        { name: "Beranda", path: "/" },
        { name: baseLabel, path: basePath },
        { name: course.title, path: `${basePath}/${course.slug}` },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "Course",
        name: course.title,
        description: course.seo.description,
        provider: {
          "@type": "EducationalOrganization",
          name: settings.legalName,
          url: settings.websiteUrl,
        },
        educationalLevel: formatCourseLevel(course.level, course.levelLabelId),
        inLanguage: "id",
      },
    ];

    if (course.faqs.length > 0) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: course.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      });
    }

    return schemas;
  }, [course, isKursusRoute]);

  usePageSeo({
    title: course ? course.seo.title : "Kursus Tidak Ditemukan",
    description: course
      ? course.seo.description
      : "Kursus yang Anda cari tidak tersedia.",
    canonicalPath: course
      ? `${isKursusRoute ? "/kursus" : "/program"}/${course.slug}`
      : location.pathname,
    imageUrl: course?.thumbnail || undefined,
    noIndex: !course,
    structuredData,
  });

  if (!course) {
    if (!isLoaded) {
      return <PublicDetailSkeleton label="Memuat detail kursus..." />;
    }
    return (
      <NotFoundPage
        title="Kursus Tidak Ditemukan"
        description="Kursus yang Anda cari mungkin telah dipindahkan, belum dipublikasikan, atau tautan yang dibuka tidak valid."
      />
    );
  }

  const verifiedInstructor = course.instructorId
    ? mentors.find((m) => m.id === course.instructorId)
    : undefined;
  const relatedCourses = courses
    .filter((c) => c.id !== course.id && c.pathType === course.pathType)
    .slice(0, 3);

  const activeStage = levelStages[activeLevelIdx] ?? levelStages[0];

  const whatsappMessage = `Halo ${settings.brandName}, saya tertarik mendaftar kursus "${course.title}" dengan format belajar ${selectedFormat}. Mohon info jadwal dan biaya resminya.`;
  const whatsappUrl = settings.whatsappNumber
    ? `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
        whatsappMessage
      )}`
    : null;

  return (
    <>
      {/* 1. Hero Banner (Educourse-inspired overview with quick facts bar) */}
      <section className="border-b border-slate-800 bg-brand-950 pt-10 pb-12 text-white lg:pt-12 lg:pb-16">
        <Container>
          <Breadcrumb
            dark
            items={[
              { label: "Beranda", to: "/" },
              {
                label: isKursusRoute ? "Kursus" : "Program",
                to: isKursusRoute ? "/kursus" : "/program",
              },
              { label: course.title },
            ]}
          />

          <div className="mt-2 grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-brand-400">
                <span>{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{formatCourseLevel(course.level, course.levelLabelId)}</span>
                <span aria-hidden="true">·</span>
                <span>{course.format.join(" / ")}</span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {course.title}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                {course.description}
              </p>

              {/* Quick Facts Grid */}
              <dl className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                    <Monitor
                      className="h-3.5 w-3.5 text-brand-400"
                      aria-hidden="true"
                    />
                    <span>Metode</span>
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-white">
                    {supportsOnline && supportsOffline
                      ? "Online / Offline"
                      : course.format.join(" / ")}
                  </dd>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                    <Clock
                      className="h-3.5 w-3.5 text-brand-400"
                      aria-hidden="true"
                    />
                    <span>Durasi</span>
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-white">
                    {course.duration.replace(" (Contoh Durasi)", "")}
                    {typeof course.totalMeetings === "number" && course.totalMeetings > 0 && (
                      <span className="mt-0.5 block text-[11px] font-medium text-brand-300">
                        {course.totalMeetings} Pertemuan
                      </span>
                    )}
                  </dd>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                    <Calendar
                      className="h-3.5 w-3.5 text-brand-400"
                      aria-hidden="true"
                    />
                    <span>Kurikulum</span>
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-white">
                    {course.curriculum.length} Modul
                  </dd>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                    <Users
                      className="h-3.5 w-3.5 text-brand-400"
                      aria-hidden="true"
                    />
                    <span>Tingkat</span>
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-white">
                    {course.levelLabelId}
                  </dd>
                </div>
              </dl>

              <p className="flex items-center gap-2 text-xs text-brand-300">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Jadwal dapat disesuaikan dengan waktu siswa.</span>
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-white/10 shadow-lg lg:ml-auto lg:mr-0">
                <ArtworkThumbnail
                  src={course.thumbnail}
                  alt={`Sampul kursus ${course.title}`}
                  kicker={course.category}
                  title={course.title}
                  variant="course"
                  accent={course.visualAccent}
                  aspectClass="aspect-square"
                  priority
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. Main Body + Sticky Enrollment Card */}
      <section className="border-b border-slate-200 bg-slate-50 py-10 sm:py-12 lg:py-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left Main Content */}
            <div className="space-y-8 lg:col-span-8">
              {course.isSampleCurriculum && (
                <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-4 text-sm text-slate-700">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Catatan Kurikulum:
                    </strong>{" "}
                    Susunan modul dan durasi di bawah dapat disesuaikan dengan
                    kebutuhan peserta, jadwal Online/Offline, maupun permintaan
                    instansi setelah konfirmasi resmi.
                  </p>
                </div>
              )}

              {/* Tentang Program */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="text-xs font-semibold tracking-[0.12em] text-brand-700 uppercase">
                  Tentang Program
                </p>
                <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
                  Apa yang Akan Anda Pelajari?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {course.longDescription}
                </p>

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Keterampilan Inti yang Dikuasai
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {course.skillsGained.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Level Progression Tabs (Educourse Starter -> Beginner inspired) */}
              {activeStage && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <p className="text-xs font-semibold tracking-[0.12em] text-brand-700 uppercase">
                    Alur Kemampuan
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
                    Tahapan &amp; Modul Pembelajaran
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Materi dibagi bertahap agar peserta memahami konsep dasar
                    terlebih dahulu sebelum menyelesaikan praktik proyek.
                  </p>

                  {levelStages.length > 1 && (
                    <div
                      className="mt-5 inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5"
                      role="tablist"
                      aria-label="Pilih tahapan level kursus"
                    >
                      {levelStages.map((stage, idx) => {
                        const isActive = idx === activeLevelIdx;
                        return (
                          <button
                            key={stage.code}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveLevelIdx(idx)}
                            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                              isActive
                                ? "bg-brand-700 text-white shadow-xs"
                                : "text-slate-700 hover:bg-white hover:text-slate-900"
                            }`}
                          >
                            {stage.code}: {stage.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold text-brand-700">
                          {activeStage.code}
                        </p>
                        <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                          {activeStage.name}
                        </h3>
                      </div>
                      <span className="font-mono text-xs text-slate-500">
                        {activeStage.modules.length} Modul
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {activeStage.focus}
                    </p>

                    <div className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                      {activeStage.modules.map((mod, idx) => (
                        <div
                          key={mod.title}
                          className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-4"
                        >
                          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-brand-700">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {mod.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                              {mod.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {activeStage.outcomes.length > 0 && (
                      <div className="mt-5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                          <FolderKanban
                            className="h-3.5 w-3.5 text-brand-700"
                            aria-hidden="true"
                          />
                          <span>Target Capaian &amp; Praktik</span>
                        </p>
                        <ul className="mt-2.5 space-y-2">
                          {activeStage.outcomes.map((outcome, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700"
                              >
                                <Check className="h-2.5 w-2.5" strokeWidth={3} />
                              </span>
                              <span>{outcome}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Fasilitas yang Didapatkan */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="text-xs font-semibold tracking-[0.12em] text-brand-700 uppercase">
                  Benefit Peserta
                </p>
                <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
                  Fasilitas yang Didapatkan
                </h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {DEFAULT_FACILITIES.map((facility) => (
                    <li
                      key={facility}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white"
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                      <span className="leading-snug">{facility}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Target Peserta & Prasyarat */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <h2 className="text-base font-bold">Target Peserta</h2>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600">
                    {course.targetParticipants.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2 text-slate-900">
                    <BookOpen
                      className="h-4 w-4 text-brand-700"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-bold">Prasyarat Mengikuti</h2>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600">
                    {course.prerequisites.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Profil Pengajar Resmi */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="text-xs font-semibold tracking-[0.12em] text-brand-700 uppercase">
                  Mentor
                </p>
                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  Profil Pengajar
                </h2>
                {verifiedInstructor ? (
                  <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
                    <img
                      src={verifiedInstructor.photo}
                      alt={`Potret ${verifiedInstructor.name}`}
                      referrerPolicy="no-referrer"
                      className={`aspect-[3/4] w-24 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover ${
                        verifiedInstructor.photoPosition ?? "object-top"
                      }`}
                    />
                    <div className="space-y-3">
                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {verifiedInstructor.name}
                        </p>
                        <p className="text-sm font-medium text-brand-700">
                          {verifiedInstructor.role}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {verifiedInstructor.industryBackground} ·{" "}
                          <span className="font-mono tabular-nums">
                            {verifiedInstructor.experienceLabel}
                          </span>
                        </p>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-600">
                        {verifiedInstructor.bio}
                      </p>
                      {verifiedInstructor.certifications.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {verifiedInstructor.certifications.map((cert) => (
                            <li
                              key={cert}
                              className="flex items-start gap-2 text-xs text-slate-700"
                            >
                              <ShieldCheck
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700"
                                aria-hidden="true"
                              />
                              <span>{cert}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {verifiedInstructor.portfolioUrl && isSafeHttpUrl(verifiedInstructor.portfolioUrl) && (
                        <a
                          href={verifiedInstructor.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-brand-700 hover:underline"
                        >
                          <span>Lihat Portofolio Mentor →</span>
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    Profil mentor untuk angkatan berikutnya akan diumumkan
                    setelah jadwal kelas dikonfirmasi oleh manajemen{" "}
                    {settings.brandName}.
                  </p>
                )}
              </div>

              {/* FAQ Accordion */}
              {course.faqs.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <p className="text-xs font-semibold tracking-[0.12em] text-brand-700 uppercase">
                    FAQ
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Pertanyaan Seputar Kursus Ini
                  </h2>
                  <div className="mt-5 space-y-2.5">
                    {course.faqs.map((faq, idx) => {
                      const isOpen = openFaqIdx === idx;
                      return (
                        <div
                          key={faq.question}
                          className={`rounded-xl border transition-colors ${
                            isOpen
                              ? "border-brand-300 bg-brand-50/30"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <h3>
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() =>
                                setOpenFaqIdx(isOpen ? null : idx)
                              }
                              className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left"
                            >
                              <span className="text-sm font-semibold text-slate-900">
                                {faq.question}
                              </span>
                              <span
                                aria-hidden="true"
                                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                                  isOpen
                                    ? "bg-brand-700 text-white"
                                    : "bg-brand-50 text-brand-700"
                                }`}
                              >
                                {isOpen ? (
                                  <Minus className="h-3 w-3" />
                                ) : (
                                  <Plus className="h-3 w-3" />
                                )}
                              </span>
                            </button>
                          </h3>
                          {isOpen && (
                            <p className="border-t border-slate-100 px-4 pt-3 pb-4 text-sm leading-relaxed text-slate-600">
                              {faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sticky Investment & Online/Offline Selector Card */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Pilih Format Belajar
                  </p>
                  <div
                    className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
                    role="group"
                    aria-label="Pilih format Online atau Offline"
                  >
                    <button
                      type="button"
                      disabled={!supportsOnline}
                      onClick={() => setSelectedFormat("Online")}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                        selectedFormat === "Online"
                          ? "bg-brand-700 text-white shadow-xs"
                          : supportsOnline
                          ? "text-slate-700 hover:bg-white"
                          : "cursor-not-allowed text-slate-400"
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Online</span>
                    </button>
                    <button
                      type="button"
                      disabled={!supportsOffline}
                      onClick={() => setSelectedFormat("Offline")}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                        selectedFormat === "Offline"
                          ? "bg-brand-700 text-white shadow-xs"
                          : supportsOffline
                          ? "text-slate-700 hover:bg-white"
                          : "cursor-not-allowed text-slate-400"
                      }`}
                    >
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Offline</span>
                    </button>
                  </div>
                  {!supportsOffline && (
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Kelas ini saat ini berfokus pada format Online / Hybrid.
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <p className="text-xs font-medium text-slate-500">
                    Investasi Pembelajaran
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                    {formatRupiah(course.price)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedFormat === "Online"
                      ? "Sesi live interaktif daring untuk seluruh Indonesia."
                      : "Pertemuan tatap muka di wilayah Sukabumi, Jawa Barat."}
                  </p>
                </div>

                <dl className="space-y-2.5 border-y border-slate-100 py-4 text-xs sm:text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-slate-500">Mode Terpilih</dt>
                    <dd className="text-right font-semibold text-brand-700">
                      {selectedFormat}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-slate-500">Durasi</dt>
                    <dd className="text-right font-mono font-medium tabular-nums text-slate-900">
                      {course.duration.replace(" (Contoh Durasi)", "")}
                    </dd>
                  </div>
                  {typeof course.totalMeetings === "number" && course.totalMeetings > 0 && (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-slate-500">Total Pertemuan</dt>
                      <dd className="text-right font-mono font-medium tabular-nums text-slate-900">
                        {course.totalMeetings} Pertemuan
                      </dd>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-slate-500">Tingkat</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {formatCourseLevel(course.level, course.levelLabelId)}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-slate-500">Kategori</dt>
                    <dd className="text-right font-medium">
                      <Link
                        to={`/kategori/${course.categorySlug}`}
                        className="text-brand-700 hover:underline"
                      >
                        {course.category}
                      </Link>
                    </dd>
                  </div>
                </dl>

                <div className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-2.5 text-xs text-brand-900">
                  <Calendar
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <span>Jadwal dapat disesuaikan dengan waktu siswa.</span>
                </div>

                <ul className="space-y-2 text-xs text-slate-600">
                  {DEFAULT_FACILITIES.slice(0, 4).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2.5 pt-1">
                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                    >
                      <span>Daftar Kursus ({selectedFormat})</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={`/kontak?program=${encodeURIComponent(course.slug)}`}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                    >
                      <span>Daftar atau Konsultasi</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <Link
                    to={`/kontak?program=${encodeURIComponent(course.slug)}`}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
                  >
                    Konsultasi via Formulir
                  </Link>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <SocialShareBar
                    label="Bagikan Program Ini"
                    title={course.title}
                    description={course.description}
                    path={`${isKursusRoute ? "/kursus" : "/program"}/${course.slug}`}
                    compact
                  />
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      {/* 3. Related Courses */}
      {relatedCourses.length > 0 && (
        <section className="bg-white py-12 lg:py-16">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Kursus Terkait Lainnya
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Jelajahi kursus lain dalam jalur {course.category}.
                </p>
              </div>
              <Link
                to="/kursus"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                Semua Kursus →
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedCourses.map((item) => (
                <CourseCard key={item.id} course={item} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
