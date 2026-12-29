import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CourseCard } from "../components/course/CourseCard";
import { CourseFilter } from "../components/course/CourseFilter";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { PublicCatalogSkeleton } from "../components/shared/Skeleton";
import { useSiteData } from "../context/SiteDataContext";
import { CATEGORIES } from "../data/categories";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import type { LearningFormat, LearningPathType } from "../types/course";

export function ProgramsPage() {
  const { courses, isLoaded } = useSiteData();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPath, setSelectedPath] = useState<"all" | LearningPathType>(
    "all"
  );
  const [selectedFormat, setSelectedFormat] = useState<"all" | LearningFormat>(
    "all"
  );

  usePageSeo({
    title: "Daftar Program Kursus & Pelatihan",
    description:
      "Jelajahi katalog lengkap kursus coding, Web Development, Python, UI/UX Design, Digital Marketing, dan Soft Skills di ARIDEV STUDIO CREATIVE.",
    canonicalPath: "/program",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Program", path: "/program" },
    ]),
  });

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesPath =
        selectedPath === "all" || course.pathType === selectedPath;
      const matchesFormat =
        selectedFormat === "all" || course.format.includes(selectedFormat);
      const matchesSearch =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q) ||
        course.skillsGained.some((s) => s.toLowerCase().includes(q));
      return matchesPath && matchesFormat && matchesSearch;
    });
  }, [courses, searchQuery, selectedPath, selectedFormat]);

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-14">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Program" }]}
          />
          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-semibold text-brand-700">
              Katalog Program Pembelajaran
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Kursus Coding, Desain, Pemasaran Digital, dan Soft Skills
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Temukan program terstruktur yang tersedia dalam format Online,
              Offline di Sukabumi, maupun Hybrid. Silabus dan jadwal dapat
              disesuaikan untuk kebutuhan kelas privat atau instansi.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-b border-slate-200 bg-slate-50 py-12 lg:py-16">
        <Container className="space-y-8">
          <CourseFilter
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedPath={selectedPath}
            onPathChange={setSelectedPath}
            selectedFormat={selectedFormat}
            onFormatChange={setSelectedFormat}
            totalResults={filteredCourses.length}
          />

          {!isLoaded ? (
            <PublicCatalogSkeleton count={6} label="Memuat katalog program..." />
          ) : filteredCourses.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                Belum Ada Program yang Cocok
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Tidak ditemukan program dengan kombinasi pencarian atau filter
                saat ini. Anda dapat mereset filter atau berkonsultasi untuk
                kebutuhan kurikulum khusus.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedPath("all");
                    setSelectedFormat("all");
                  }}
                  className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
                >
                  Tampilkan Semua Program
                </button>
                <Link
                  to="/kontak"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  Konsultasi Topik Khusus
                </Link>
              </div>
            </div>
          )}
        </Container>
      </section>

      {/* Topic Directory */}
      <section className="bg-white py-12 lg:py-16">
        <Container>
          <h2 className="text-xl font-bold text-slate-900">
            Jelajahi Berdasarkan Bidang Keahlian
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Pilih bidang minat untuk melihat keterkaitan materi maupun opsi
            pembelajaran privat dan pelatihan.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/kategori/${cat.slug}`}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
