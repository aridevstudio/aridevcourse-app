import { useMemo } from "react";
import { ArrowRight, MapPin, Monitor, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { CourseCard } from "../components/course/CourseCard";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { PublicCatalogSkeleton } from "../components/shared/Skeleton";
import { useSiteData } from "../context/SiteDataContext";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import type { LearningPathType } from "../types/course";

type FormatFilter = "all" | "online" | "offline";

function parseFormat(raw: string | null): FormatFilter {
  if (raw === "online") return "online";
  if (raw === "offline") return "offline";
  return "all";
}

function parsePath(raw: string | null): "all" | LearningPathType {
  if (raw === "hard-skills") return "hard-skills";
  if (raw === "soft-skills") return "soft-skills";
  return "all";
}

export function CoursesPage() {
  const { courses, settings, isLoaded } = useSiteData();
  const [searchParams, setSearchParams] = useSearchParams();
  const formatFilter = parseFormat(searchParams.get("format"));
  const pathFilter = parsePath(searchParams.get("jalur"));

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesFormat =
        formatFilter === "all"
          ? true
          : formatFilter === "online"
          ? course.format.includes("Online") || course.format.includes("Hybrid")
          : course.format.includes("Offline");
      const matchesPath =
        pathFilter === "all" ? true : course.pathType === pathFilter;
      return matchesFormat && matchesPath;
    });
  }, [courses, formatFilter, pathFilter]);

  const pageMeta = useMemo(() => {
    if (formatFilter === "online") {
      return {
        title: "Kursus Online Interaktif",
        description:
          "Daftar kursus coding, UI/UX, digital marketing, dan soft skills online interaktif bersama mentor PT ARIDEV STUDIO CREATIVE dari seluruh Indonesia.",
      };
    }
    if (formatFilter === "offline") {
      return {
        title: "Kursus Offline Sukabumi",
        description:
          "Kelas tatap muka kursus coding, desain UI/UX, dan keterampilan digital di Sukabumi bersama mentor praktisi PT ARIDEV STUDIO CREATIVE.",
      };
    }
    return {
      title: "Kursus Online & Offline",
      description:
        "Pilih kursus pemrograman, UI/UX, data analysis, digital marketing, dan soft skills dengan pilihan format belajar Online maupun Offline di Sukabumi.",
    };
  }, [formatFilter]);

  const structuredData = useMemo(() => {
    const baseUrl = settings.websiteUrl.replace(/\/$/, "");
    return [
      buildBreadcrumbSchema([
        { name: "Beranda", path: "/" },
        { name: "Kursus", path: "/kursus" },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: pageMeta.title,
        description: pageMeta.description,
        itemListElement: filteredCourses.map((course, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Course",
            name: course.title,
            description: course.description,
            url: `${baseUrl}/kursus/${course.slug}`,
            provider: {
              "@type": "EducationalOrganization",
              name: settings.legalName,
            },
          },
        })),
      },
    ];
  }, [filteredCourses, pageMeta, settings]);

  usePageSeo({
    title: pageMeta.title,
    description: pageMeta.description,
    canonicalPath: "/kursus",
    structuredData,
  });

  function updateParam(key: "format" | "jalur", value: string) {
    const next = new URLSearchParams(searchParams);
    if (value === "all") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  return (
    <>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white py-10 sm:py-14 lg:py-16">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Kursus" }]}
          />

          <div className="max-w-3xl space-y-3">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-6 bg-brand-700" />
              <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">
                Katalog Kursus
              </p>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {formatFilter === "online"
                ? "Kursus Online Interaktif"
                : formatFilter === "offline"
                ? "Kursus Offline Sukabumi"
                : "Kursus Online & Offline"}
            </h1>

            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              {pageMeta.description}
            </p>
          </div>

          {/* Primary Online / Offline Switcher */}
          <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1.5"
              role="group"
              aria-label="Filter format kursus Online atau Offline"
            >
              {(
                [
                  { value: "all", label: "Semua Format", icon: Sparkles },
                  { value: "online", label: "Online", icon: Monitor },
                  {
                    value: "offline",
                    label: "Offline (Sukabumi)",
                    icon: MapPin,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = formatFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => updateParam("format", tab.value)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                      active
                        ? "bg-brand-700 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
              role="group"
              aria-label="Filter jalur keterampilan"
            >
              {(
                [
                  { value: "all", label: "Semua Jalur" },
                  { value: "hard-skills", label: "Hard Skills" },
                  { value: "soft-skills", label: "Soft Skills" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => updateParam("jalur", tab.value)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    pathFilter === tab.value
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Course Grid */}
      <section className="border-b border-slate-200 bg-slate-50 py-12 lg:py-16">
        <Container>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            <p>
              Menampilkan{" "}
              <strong className="font-mono font-semibold tabular-nums text-slate-900">
                {filteredCourses.length}
              </strong>{" "}
              kursus
              {formatFilter !== "all"
                ? ` (${formatFilter === "online" ? "Online" : "Offline Sukabumi"})`
                : ""}
            </p>
            <Link
              to="/private-class"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              <span>Butuh kelas privat 1-on-1?</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {!isLoaded ? (
            <PublicCatalogSkeleton count={6} label="Memuat daftar kursus..." />
          ) : filteredCourses.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-base font-semibold text-slate-900">
                Tidak ada kursus yang cocok dengan filter ini.
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Coba ubah pilihan format Online / Offline atau jalur
                keterampilan.
              </p>
              <button
                type="button"
                onClick={() => setSearchParams({}, { replace: true })}
                className="mt-5 inline-flex items-center rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
              >
                Reset Filter
              </button>
            </div>
          )}
        </Container>
      </section>

      {/* Bottom Consultation Strip */}
      <section className="bg-white py-12 lg:py-14">
        <Container>
          <div className="flex flex-col gap-5 rounded-2xl bg-brand-950 p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div className="max-w-xl space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Bingung memilih kelas Online atau Offline?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Diskusikan target belajar, jadwal, dan latar belakang Anda agar
                tim kami membantu merekomendasikan jalur yang paling pas.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              {settings.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
                    `Halo ${settings.brandName}, saya ingin konsultasi pilihan kursus Online/Offline.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-500"
                >
                  Konsultasi WhatsApp
                </a>
              )}
              <Link
                to="/kontak"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-slate-400 hover:bg-slate-900"
              >
                Buka Formulir
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
