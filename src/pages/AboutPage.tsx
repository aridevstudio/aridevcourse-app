import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { LearningJourney } from "../components/home/LearningJourney";
import { LearningMethods } from "../components/home/LearningMethods";
import { MentorsSection } from "../components/home/MentorsSection";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { useSiteData } from "../context/SiteDataContext";
import { WHY_CHOOSE_US_ITEMS } from "../lib/constants";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

export function AboutPage() {
  const { settings } = useSiteData();
  usePageSeo({
    title: "Tentang Kami",
    description:
      "Kenali visi, misi, dan pendekatan pembelajaran ARIDEV STUDIO CREATIVE dalam membangun kompetensi digital di Sukabumi dan seluruh Indonesia.",
    canonicalPath: "/tentang-kami",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Tentang Kami", path: "/tentang-kami" },
    ]),
  });

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-16">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Tentang Kami" }]}
          />

          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-5 lg:col-span-7">
              <p className="text-sm font-semibold text-brand-700">
                Profil Lembaga
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Pendidikan Digital Praktis untuk Individu, Pelajar, dan Organisasi.
              </h1>
              <p className="text-base leading-relaxed text-slate-600">
                <strong className="font-semibold text-slate-900">
                  {settings.legalName}
                </strong>{" "}
                berdiri sejak {settings.foundedYear} sebagai mitra teknologi
                dan pendidikan digital dengan semangat{" "}
                <strong className="font-semibold text-slate-900">
                  “{settings.tagline}”
                </strong>{" "}
                untuk membantu pelajar, mahasiswa, profesional, serta pelaku
                usaha menguasai keterampilan teknis dan kecakapan kerja di era
                digital.
              </p>
              <p className="text-base leading-relaxed text-slate-600">
                Berbasis di {settings.officialAddress}, kami melayani
                pembelajaran tatap muka di wilayah Sukabumi serta membuka akses
                pelatihan daring interaktif bagi peserta maupun institusi di
                seluruh Indonesia. Profil agensi dan layanan teknologi kami juga
                dapat diakses di{" "}
                <a
                  href={settings.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-brand-700 hover:underline"
                >
                  {settings.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
                .
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_coding_studio_1797174617989.jpg"
                  alt="Suasana belajar kolaboratif di ARIDEV STUDIO CREATIVE"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-16">
        <Container>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-8">
              <h2 className="text-xl font-bold text-slate-900">Visi Kami</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Menjadi mitra pendidikan digital dan pengembangan keterampilan
                profesional yang tepercaya di Sukabumi dan Indonesia dalam
                mencetak talenta yang adaptif, terampil, dan siap berkarya.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-8">
              <h2 className="text-xl font-bold text-slate-900">Misi Kami</h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600">
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <span>
                    Menyelenggarakan kursus dan pelatihan berbasis praktik yang
                    ramah bagi pemula.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <span>
                    Mengintegrasikan penguasaan teknologi (Hard Skills) dengan
                    keterampilan komunikasi dan manajemen (Soft Skills).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <span>
                    Mendukung sekolah, kampus, UMKM, dan instansi melalui
                    pelatihan kolaboratif yang terukur.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-slate-200 bg-white py-14 lg:py-16">
        <Container>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Prinsip Pembelajaran Kami
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_US_ITEMS.map((item) => (
              <div
                key={item.number}
                className="rounded-xl border border-slate-200 bg-slate-50 p-6"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-brand-700">
                  {item.number}.
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/program"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
            >
              <span>Jelajahi Program</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/kontak"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
            >
              Konsultasi Sekarang
            </Link>
          </div>
        </Container>
      </section>

      <LearningMethods />
      <LearningJourney />
      <MentorsSection />
    </>
  );
}
