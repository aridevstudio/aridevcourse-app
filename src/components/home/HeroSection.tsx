import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Container } from "../shared/Container";

const HERO_PILLARS = [
  {
    title: "Hard & Soft Skills",
    detail: "Teknis digital dan komunikasi kerja.",
  },
  {
    title: "Reguler & Private",
    detail: "Kelompok kecil atau mentoring 1-on-1.",
  },
  {
    title: "Online Nasional",
    detail: "Kelas interaktif dari mana saja.",
  },
  {
    title: "Offline Sukabumi",
    detail: "Tatap muka dan pelatihan instansi.",
  },
];

export function HeroSection() {
  return (
    <section className="border-b border-slate-200 bg-white pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-16">
      <Container>
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy Column */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold text-brand-700 sm:text-sm">
              Edukasi Digital & Pelatihan · Sukabumi & Online
            </p>

            <h1 className="mt-3 text-[clamp(1.9rem,3.8vw,3.35rem)] font-bold leading-[1.14] tracking-tight text-slate-900">
              Kembangkan Keterampilan Digital, Wujudkan Masa Depan Profesional.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Kursus, pelatihan, dan mentoring terstruktur untuk pelajar,
              mahasiswa, profesional, dan instansi.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/program"
                className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
              >
                <span>Jelajahi Program</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/kontak"
                className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                Konsultasi Sekarang
              </Link>
            </div>
          </div>

          {/* Right Editorial Media Column */}
          <div className="lg:col-span-5">
            <div className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_coding_studio_1797174617989.jpg"
                alt="Peserta belajar pengembangan aplikasi digital dan berdiskusi bersama mentor di ruang belajar ARIDEV STUDIO CREATIVE"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto"
              />
            </div>
          </div>
        </div>

        {/* Compact 2x2 / 4-Column Structural Strip */}
        <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:mt-10 lg:grid-cols-4">
          {HERO_PILLARS.map((pillar) => (
            <div key={pillar.title} className="bg-slate-50 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 sm:text-sm">
                <Check
                  className="h-4 w-4 shrink-0 text-brand-700"
                  aria-hidden="true"
                />
                <span>{pillar.title}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {pillar.detail}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
