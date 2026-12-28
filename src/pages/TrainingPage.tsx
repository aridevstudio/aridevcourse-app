import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { PARTNERSHIP_TARGETS } from "../lib/constants";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

const TRAINING_PROGRAMS = [
  {
    title: "Pelatihan Pengembangan Web & Aplikasi",
    description:
      "Peningkatan kapasitas tim teknis dalam membangun antarmuka web modern, pengelolaan basis data, dan kolaborasi kode.",
  },
  {
    title: "Workshop Produktivitas Digital & Pengolahan Data",
    description:
      "Pemanfaatan alat kerja digital, pembersihan data, pelaporan terstruktur, serta pengenalan AI untuk efisiensi kerja.",
  },
  {
    title: "Pelatihan Digital Marketing untuk UMKM & Tim Bisnis",
    description:
      "Pendampingan penyusunan strategi konten, optimasi pencarian lokal (SEO), dan komunikasi merek yang konsisten.",
  },
  {
    title: "Pengembangan Soft Skills & Kepemimpinan",
    description:
      "Pelatihan komunikasi profesional, public speaking, presentasi kerja, pemecahan masalah, dan manajemen proyek tim.",
  },
];

export function TrainingPage() {
  usePageSeo({
    title: "Program Pelatihan Korporasi, Sekolah & Instansi",
    description:
      "Layanan pelatihan teknologi informasi, bootcamp, workshop, dan pengembangan soft skills bagi perusahaan, sekolah, universitas, UMKM, dan instansi pemerintah.",
    canonicalPath: "/pelatihan",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Pelatihan", path: "/pelatihan" },
    ]),
  });

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-16">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Pelatihan" }]}
          />

          <div className="max-w-3xl space-y-4">
            <p className="text-sm font-semibold text-brand-700">
              Pelatihan Korporasi, Institusi, & Komunitas
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Program Pelatihan Kustomisasi untuk Organisasi & Lembaga Pendidikan
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              ARIDEV STUDIO CREATIVE bermitra dengan sekolah, perguruan tinggi,
              instansi pemerintah, perusahaan, UMKM, dan komunitas profesional
              dalam menyelenggarakan workshop, bootcamp intensif, serta
              pelatihan in-house secara offline maupun online.
            </p>
            <div className="pt-2">
              <Link
                to="/kontak?program=pelatihan-instansi"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
              >
                <span>Diskusikan Kebutuhan Pelatihan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-16">
        <Container>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Bidang Pelatihan yang Dapat Diselenggarakan
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {TRAINING_PROGRAMS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-slate-200 bg-white py-14 lg:py-16">
        <Container>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Mitra yang Kami Layani
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PARTNERSHIP_TARGETS.map((partner) => (
              <div
                key={partner.title}
                className="rounded-xl border border-slate-200 bg-slate-50 p-6"
              >
                <div className="flex items-center gap-2 text-slate-900">
                  <Check
                    className="h-4 w-4 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold">{partner.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {partner.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-xl border border-slate-200 bg-brand-950 p-8 text-white sm:flex sm:items-center sm:justify-between sm:gap-8">
            <div className="max-w-xl space-y-2">
              <h3 className="text-xl font-bold">
                Butuh Proposal atau Penyesuaian Silabus Pelatihan?
              </h3>
              <p className="text-sm text-slate-300">
                Ceritakan jumlah peserta, latar belakang tim, dan durasi yang
                diinginkan agar kami dapat menyusun rancangan materi yang tepat.
              </p>
            </div>
            <Link
              to="/kontak?program=pelatihan-instansi"
              className="mt-6 inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-500 sm:mt-0"
            >
              Hubungi Tim Kami
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
