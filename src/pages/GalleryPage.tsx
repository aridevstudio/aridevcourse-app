import { Link } from "react-router-dom";
import { GallerySection } from "../components/home/GallerySection";
import { MentorsSection } from "../components/home/MentorsSection";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

export function GalleryPage() {
  usePageSeo({
    title: "Portofolio Kegiatan, Galeri Dokumentasi & Mentor Bersertifikasi",
    description:
      "Portofolio kegiatan Seminar Nasional Hybrid UI/UX Desain, dokumentasi kelas tatap muka, workshop teknologi, serta profil mentor ARIDEV STUDIO CREATIVE.",
    canonicalPath: "/galeri",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Portofolio & Galeri", path: "/galeri" },
    ]),
  });

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-14">
        <Container>
          <Breadcrumb
            items={[
              { label: "Beranda", to: "/" },
              { label: "Portofolio & Galeri" },
            ]}
          />
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl space-y-3">
              <p className="text-sm font-semibold text-brand-700">
                Portofolio Kegiatan & Tim Pembimbing
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Portofolio Seminar, Galeri Dokumentasi & Mentor
              </h1>
              <p className="text-base leading-relaxed text-slate-600">
                Dokumentasi kolaborasi Seminar Nasional UI/UX Desain, aktivitas
                kelas reguler, serta profil mentor praktisi ARIDEV STUDIO
                CREATIVE.
              </p>
            </div>
            <Link
              to="/program"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
            >
              Jelajahi Program
            </Link>
          </div>
        </Container>
      </section>

      <GallerySection showAllLink={false} />
      <MentorsSection />
    </>
  );
}
