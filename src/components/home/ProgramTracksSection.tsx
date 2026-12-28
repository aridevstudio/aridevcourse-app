import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Handshake,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Container } from "../shared/Container";

export interface ProgramTrackItem {
  id: string;
  title: string;
  description: string;
  features: string[];
  to: string;
  linkLabel: string;
  ariaLabel: string;
  icon: LucideIcon;
  featured?: boolean;
}

export const PROGRAM_TRACKS: ProgramTrackItem[] = [
  {
    id: "track-kursus-reguler",
    title: "Kursus Online & Offline",
    description:
      "Belajar keterampilan digital secara terstruktur melalui kelas online nasional maupun tatap muka di Sukabumi bersama mentor.",
    features: [
      "8+ program & 25 bidang keahlian",
      "Jalur Hard Skills & Soft Skills",
      "Praktik langsung berbasis proyek",
      "Diskusi & umpan balik mentor",
      "Pilihan online, offline & hybrid",
    ],
    to: "/kursus",
    linkLabel: "Lihat Selengkapnya",
    ariaLabel: "Lihat selengkapnya program Kursus Online dan Offline",
    icon: Video,
    featured: true,
  },
  {
    id: "track-private-bootcamp",
    title: "Private Class & Bootcamp",
    description:
      "Pendampingan intensif 1-on-1 atau kelompok kecil bersama mentor praktisi. Cocok untuk target belajar cepat dan terarah.",
    features: [
      "Live session bersama mentor",
      "Kurikulum sesuai target peserta",
      "Jadwal belajar lebih fleksibel",
      "Tinjauan kode & portofolio proyek",
      "Tersedia online & offline Sukabumi",
    ],
    to: "/private-class",
    linkLabel: "Lihat Selengkapnya",
    ariaLabel: "Lihat selengkapnya program Private Class dan Bootcamp",
    icon: BookOpen,
  },
  {
    id: "track-partnership",
    title: "Partnership & Kolaborasi",
    description:
      "Kerja sama strategis untuk kampus, sekolah, LPK, dan komunitas dalam menyelenggarakan seminar, webinar, serta workshop digital.",
    features: [
      "Sekolah, SMK & perguruan tinggi",
      "Seminar nasional & webinar hybrid",
      "Workshop & pelatihan komunitas",
      "Kolaborasi konten & pemateri",
      "Pengembangan website & sistem",
    ],
    to: "/event",
    linkLabel: "Lihat Selengkapnya",
    ariaLabel: "Lihat selengkapnya program Partnership dan Kolaborasi",
    icon: Handshake,
  },
  {
    id: "track-corporate-training",
    title: "Corporate Training",
    description:
      "Pelatihan in-house untuk tim perusahaan, UMKM, dan instansi dengan silabus serta studi kasus sesuai kebutuhan kerja.",
    features: [
      "Web development & UI/UX design",
      "Digital marketing, SEO & data",
      "Microsoft Office & produktivitas",
      "Public speaking & leadership",
      "Onsite, live online, atau hybrid",
    ],
    to: "/pelatihan",
    linkLabel: "Lihat Selengkapnya",
    ariaLabel: "Lihat selengkapnya program Corporate Training dan Pelatihan Instansi",
    icon: Building2,
  },
];

export function ProgramTracksSection() {
  return (
    <section
      id="program-kami"
      aria-labelledby="program-kami-heading"
      className="border-b border-slate-200 bg-white py-12 sm:py-16 lg:py-20"
    >
      <Container>
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-px w-6 bg-brand-700"
            />
            <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">
              Program Kami
            </p>
          </div>

          <h2
            id="program-kami-heading"
            className="mt-3 text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold leading-[1.15] tracking-tight text-slate-900"
          >
            Pilih program belajar{" "}
            <span className="text-brand-700">sesuai kebutuhan</span>
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Mulai dari kursus digital online &amp; offline, private class
            intensif bersama mentor, kolaborasi event kampus, hingga pelatihan
            in-house untuk tim perusahaan dan instansi.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4">
          {PROGRAM_TRACKS.map((track) => {
            const Icon = track.icon;
            const isFeatured = Boolean(track.featured);

            return (
              <article
                key={track.id}
                className={`group flex h-full flex-col rounded-2xl p-6 transition-all sm:p-7 ${
                  isFeatured
                    ? "bg-brand-950 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-900 hover:border-brand-300 hover:shadow-sm"
                }`}
              >
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${
                    isFeatured
                      ? "bg-white/12 text-white"
                      : "bg-brand-50 text-brand-700"
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                <h3
                  className={`mt-6 text-xl font-bold tracking-tight ${
                    isFeatured ? "text-white" : "text-slate-900"
                  }`}
                >
                  {track.title}
                </h3>

                <p
                  className={`mt-2.5 text-sm leading-relaxed ${
                    isFeatured ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {track.description}
                </p>

                <ul className="mt-6 space-y-2.5 text-sm">
                  {track.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          isFeatured
                            ? "bg-brand-400/20 text-brand-400"
                            : "bg-brand-50 text-brand-700"
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      <span
                        className={`leading-snug ${
                          isFeatured ? "text-slate-200" : "text-slate-700"
                        }`}
                      >
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-7">
                  <Link
                    to={track.to}
                    aria-label={track.ariaLabel}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                      isFeatured
                        ? "text-brand-400 hover:text-brand-300"
                        : "text-brand-700 hover:text-brand-800"
                    }`}
                  >
                    <span>{track.linkLabel}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
