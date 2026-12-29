import { ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { CourseCard } from "../components/course/CourseCard";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { CategoryIcon } from "../components/shared/CategoryIcon";
import { Container } from "../components/shared/Container";
import { PublicCatalogSkeleton } from "../components/shared/Skeleton";
import { useSiteData } from "../context/SiteDataContext";
import { CATEGORIES, getCategoryBySlug } from "../data/categories";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { NotFoundPage } from "./NotFoundPage";

export function CategoryDetailPage() {
  const { courses: allCourses, isLoaded } = useSiteData();
  const { slug = "" } = useParams<{ slug: string }>();

  const isPathShortcut = slug === "hard-skills" || slug === "soft-skills";
  const category = getCategoryBySlug(slug);

  const pageTitle = isPathShortcut
    ? slug === "hard-skills"
      ? "Kategori Hard Skills"
      : "Kategori Soft Skills"
    : category?.seo.title ?? "Kategori Tidak Ditemukan";

  const pageDesc = isPathShortcut
    ? slug === "hard-skills"
      ? "Daftar bidang keterampilan teknis digital mulai dari pemrograman web, Python, UI/UX, hingga pemasaran digital."
      : "Daftar pelatihan pengembangan keterampilan profesional mulai dari public speaking, kepemimpinan, hingga manajemen proyek."
    : category?.seo.description ?? "Kategori pembelajaran tidak ditemukan.";

  usePageSeo({
    title: pageTitle,
    description: pageDesc,
    canonicalPath: `/kategori/${slug}`,
    noIndex: !isPathShortcut && !category,
    structuredData:
      isPathShortcut || category
        ? buildBreadcrumbSchema([
            { name: "Beranda", path: "/" },
            { name: "Program", path: "/program" },
            { name: category ? category.name : pageTitle, path: `/kategori/${slug}` },
          ])
        : undefined,
  });

  if (!isPathShortcut && !category) {
    return (
      <NotFoundPage
        title="Kategori Tidak Ditemukan"
        description="Kategori pembelajaran yang Anda cari tidak tersedia dalam katalog kami."
      />
    );
  }

  const courses = isPathShortcut
    ? allCourses.filter((c) => c.pathType === slug)
    : allCourses.filter((c) => c.categorySlug === slug);
  const pathCategories = isPathShortcut
    ? CATEGORIES.filter((c) => c.pathType === slug)
    : [];

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-16">
        <Container>
          <Breadcrumb
            items={[
              { label: "Beranda", to: "/" },
              { label: "Program", to: "/program" },
              { label: category ? category.name : pageTitle },
            ]}
          />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            {category && (
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-brand-700">
                <CategoryIcon name={category.iconName} className="h-6 w-6" />
              </span>
            )}
            <div className="max-w-3xl space-y-3">
              <p className="text-sm font-semibold text-brand-700">
                {category
                  ? category.pathType === "hard-skills"
                    ? "Jalur Hard Skills"
                    : "Jalur Soft Skills"
                  : "Jalur Pembelajaran"}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {category ? category.name : pageTitle}
              </h1>
              <p className="text-base leading-relaxed text-slate-600">
                {category ? category.longDescription : pageDesc}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {isPathShortcut && (
        <section className="border-b border-slate-200 bg-slate-50 py-12">
          <Container>
            <h2 className="text-xl font-bold text-slate-900">
              Topik dalam Jalur Ini
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pathCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/kategori/${cat.slug}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-brand-300"
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon
                      name={cat.iconName}
                      className="h-5 w-5 text-brand-700"
                    />
                    <h3 className="text-base font-semibold text-slate-900">
                      {cat.name}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    {cat.shortDescription}
                  </p>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      <section className="bg-slate-50 py-12 lg:py-16">
        <Container>
          <h2 className="text-xl font-bold text-slate-900">
            Program yang Tersedia
          </h2>

          {!isLoaded ? (
            <div className="mt-6">
              <PublicCatalogSkeleton count={3} label="Memuat program kategori..." />
            </div>
          ) : courses.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
              <h3 className="text-lg font-semibold text-slate-900">
                Tersedia melalui Private Class & Pelatihan Khusus
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                Saat ini silabus kelas reguler untuk topik{" "}
                <strong className="font-medium text-slate-900">
                  {category?.name}
                </strong>{" "}
                diselenggarakan secara fleksibel melalui format Private Class
                atau pelatihan kelompok/instansi yang disesuaikan dengan
                kebutuhan peserta.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to={`/kontak?topik=${encodeURIComponent(
                    category?.name ?? slug
                  )}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                >
                  <span>Konsultasikan Topik Ini</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/program"
                  className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  Lihat Program Lainnya
                </Link>
              </div>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
