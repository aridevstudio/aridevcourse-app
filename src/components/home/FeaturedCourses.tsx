import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { CATEGORIES } from "../../data/categories";
import type { LearningPathType } from "../../types/course";
import { CourseCard } from "../course/CourseCard";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

const HIGHLIGHT_CATEGORY_SLUGS = [
  "full-stack-development",
  "ui-ux-design",
  "python-programming",
  "public-speaking",
  "data-analysis",
  "digital-marketing",
];

export function FeaturedCourses() {
  const { courses } = useSiteData();
  const [selectedPath, setSelectedPath] = useState<"all" | LearningPathType>(
    "all"
  );

  const filteredCourses = useMemo(() => {
    return courses
      .filter((course) => {
        if (selectedPath === "all") return course.isFeatured;
        return course.pathType === selectedPath;
      })
      .slice(0, 3);
  }, [courses, selectedPath]);

  const highlightCategories = useMemo(
    () =>
      CATEGORIES.filter((cat) => HIGHLIGHT_CATEGORY_SLUGS.includes(cat.slug)),
    []
  );

  return (
    <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading
          kicker="Program Unggulan"
          title="Kursus & Jalur Keterampilan Utama"
          description="Pilih program terstruktur untuk Hard Skills dan Soft Skills. Detail silabus serta 25 bidang keahlian lengkap tersedia di halaman program."
          action={
            <Link
              to="/program"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
            >
              <span>Lihat Semua Program</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        {/* Compact Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1"
            role="group"
            aria-label="Filter kategori program unggulan"
          >
            {(
              [
                { value: "all", label: "Pilihan Utama" },
                { value: "hard-skills", label: "Hard Skills" },
                { value: "soft-skills", label: "Soft Skills" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSelectedPath(tab.value)}
                className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedPath === tab.value
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            to="/private-class"
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            Butuh jadwal privat 1-on-1? →
          </Link>
        </div>

        {/* 3 Concise Course Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>

        {/* Compact Top Categories Directory */}
        <div className="mt-8 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">
              Topik Populer:
            </span>
            {highlightCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/kategori/${cat.slug}`}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-brand-300 hover:text-brand-700"
              >
                {cat.name}
              </Link>
            ))}
          </div>
          <Link
            to="/program"
            className="shrink-0 text-xs font-semibold text-brand-700 hover:underline"
          >
            Lihat semua 25 kategori →
          </Link>
        </div>
      </Container>
    </section>
  );
}
