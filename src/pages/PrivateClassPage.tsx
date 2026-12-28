import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

const PRIVATE_CLASS_BENEFITS = [
  {
    number: "01",
    title: "Kurikulum Menyesuaikan Target Peserta",
    description:
      "Materi difokuskan pada keterampilan atau proyek spesifik yang ingin dikuasai, mulai dari nol hingga pendalaman topik tertentu.",
  },
  {
    number: "02",
    title: "Jadwal Belajar Fleksibel",
    description:
      "Waktu pertemuan disepakati bersama agar tetap selaras dengan jadwal kuliah, sekolah, maupun pekerjaan harian Anda.",
  },
  {
    number: "03",
    title: "Pilihan 1-on-1 atau Kelompok Mikro",
    description:
      "Tersedia kelas privat individu maupun kelompok kecil (2–4 orang) untuk belajar bersama rekan kerja atau teman kampus.",
  },
  {
    number: "04",
    title: "Tersedia Online & Offline Sukabumi",
    description:
      "Sesi dapat dilaksanakan secara tatap muka di Sukabumi atau daring interaktif untuk peserta dari seluruh Indonesia.",
  },
];

const PRIVATE_TOPICS = [
  "Programming Fundamentals & Logika Algoritma",
  "Web Development (HTML, CSS, JavaScript, React, Laravel)",
  "Python Programming & Otomasi Dasar",
  "UI/UX Design & Prototyping",
  "Digital Marketing & Optimasi SEO",
  "Public Speaking & Persiapan Presentasi",
];

export function PrivateClassPage() {
  usePageSeo({
    title: "Private Class & Mentoring 1-on-1",
    description:
      "Program Private Coding Class dan mentoring personal di Sukabumi maupun online dengan jadwal fleksibel dan kurikulum sesuai target peserta.",
    canonicalPath: "/private-class",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Private Class", path: "/private-class" },
    ]),
  });

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-16">
        <Container>
          <Breadcrumb
            items={[
              { label: "Beranda", to: "/" },
              { label: "Private Class" },
            ]}
          />

          <div className="max-w-3xl space-y-4">
            <p className="text-sm font-semibold text-brand-700">
              Private Coding Class & Mentoring Personal
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Pendampingan Belajar Terfokus Sesuai Ritme dan Tujuan Anda
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Private Class cocok bagi pemula yang membutuhkan perhatian penuh,
              mahasiswa yang sedang menyusun tugas akhir/proyek, maupun
              profesional yang ingin mempercepat penguasaan keterampilan digital
              tertentu.
            </p>
            <div className="pt-2">
              <Link
                to="/kontak?program=private-class"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
              >
                <span>Konsultasikan Jadwal Private Class</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-16">
        <Container>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Keunggulan Format Private Class
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {PRIVATE_CLASS_BENEFITS.map((item) => (
              <div
                key={item.number}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-brand-700">
                  {item.number}.
                </span>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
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

      <section className="bg-white py-14 lg:py-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Topik yang Dapat Dipelajari Secara Privat
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Anda dapat memilih salah satu jalur di bawah ini atau
                mengajukan kebutuhan topik khusus selama sesi konsultasi awal:
              </p>
              <ul className="space-y-3 pt-2">
                {PRIVATE_TOPICS.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-start gap-2.5 text-sm font-medium text-slate-800"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                      aria-hidden="true"
                    />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8 lg:col-span-5">
              <h3 className="text-lg font-bold text-slate-900">
                Alur Pendaftaran Private Class
              </h3>
              <ol className="mt-4 space-y-3 text-sm text-slate-600">
                <li>
                  <strong className="text-slate-900">1. Konsultasi Tujuan:</strong>{" "}
                  Sampaikan latar belakang awal dan target yang ingin dicapai.
                </li>
                <li>
                  <strong className="text-slate-900">2. Penyesuaian Silabus:</strong>{" "}
                  Kami menyusun rencana pertemuan dan opsi jadwal.
                </li>
                <li>
                  <strong className="text-slate-900">3. Mulai Sesi Belajar:</strong>{" "}
                  Kelas dimulai sesuai kesepakatan online atau offline Sukabumi.
                </li>
              </ol>
              <div className="mt-6">
                <Link
                  to="/kontak?program=private-class"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                >
                  Ajukan Konsultasi Privat
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
