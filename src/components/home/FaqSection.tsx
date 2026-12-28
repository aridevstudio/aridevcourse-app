import { useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { Container } from "../shared/Container";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const HOME_FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-pemula",
    question:
      "Apakah kursus di ARIDEV STUDIO CREATIVE cocok untuk pemula tanpa latar belakang IT?",
    answer:
      "Ya. Sebagian besar program seperti Full-Stack Web Development, Python Programming, UI/UX Design, dan Digital Marketing disusun bertahap dari konsep dasar hingga praktik proyek nyata, sehingga ramah bagi pelajar, mahasiswa non-IT, maupun profesional yang ingin beralih karier.",
  },
  {
    id: "faq-format-belajar",
    question:
      "Apa saja format belajar yang tersedia (online, offline, atau hybrid)?",
    answer:
      "Kami menyediakan kelas Online interaktif yang dapat diikuti dari seluruh Indonesia, kelas Offline tatap muka di wilayah Sukabumi dan sekitarnya, serta format Hybrid untuk program atau kegiatan tertentu sesuai kesepakatan jadwal.",
  },
  {
    id: "faq-lokasi",
    question:
      "Di mana lokasi layanan tatap muka dan apakah melayani peserta di luar Sukabumi?",
    answer:
      "PT ARIDEV STUDIO CREATIVE berbasis di Sukabumi, Jawa Barat untuk kegiatan tatap muka, workshop, dan pelatihan instansi lokal. Peserta maupun mitra dari luar kota tetap dapat mengikuti seluruh kelas reguler, private class, dan webinar secara daring.",
  },
  {
    id: "faq-private-class",
    question: "Apakah tersedia Private Class 1-on-1 dengan jadwal fleksibel?",
    answer:
      "Tersedia. Melalui program Private Class, Anda dapat belajar secara 1-on-1 atau kelompok kecil dengan materi dan kecepatan belajar yang disesuaikan target pribadi, proyek kampus, atau kebutuhan pekerjaan bersama mentor praktisi.",
  },
  {
    id: "faq-instansi",
    question:
      "Bagaimana cara kerja sama pelatihan untuk perusahaan, sekolah, kampus, atau instansi?",
    answer:
      "Tim perusahaan, UMKM, sekolah/SMK, universitas, LPK, maupun komunitas dapat mengajukan pelatihan in-house (Corporate Training), workshop, atau seminar kolaborasi. Silabus, durasi, dan studi kasus akan disesuaikan dengan kebutuhan peserta Anda.",
  },
  {
    id: "faq-pendaftaran-biaya",
    question:
      "Bagaimana cara mendaftar atau mengetahui biaya terbaru setiap program?",
    answer:
      "Silakan konsultasikan program pilihan Anda melalui halaman Kontak atau langsung menghubungi WhatsApp resmi kami di +62 823-2163-2097. Tim kami akan menginformasikan jadwal terdekat, rincian silabus, dan biaya resmi sesuai format belajar yang dipilih.",
  },
];

export function FaqSection() {
  const { faqs, settings } = useSiteData();
  const [openId, setOpenId] = useState<string | null>(
    HOME_FAQ_ITEMS[0]?.id ?? null
  );

  function toggleItem(id: string) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-20"
    >
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Header Column */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-6 bg-brand-700" />
              <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">
                FAQ
              </p>
            </div>

            <h2
              id="faq-heading"
              className="mt-3 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl"
            >
              Pertanyaan yang{" "}
              <span className="text-brand-700">sering diajukan</span>
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Informasi singkat seputar program kursus, format belajar,
              pendaftaran, dan kerja sama pelatihan bersama{" "}
              {settings.brandName}.
            </p>

            <div className="mt-6 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-5 lg:flex-col lg:items-start lg:gap-2.5">
              <Link
                to="/kontak"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
              >
                <span>Masih ada pertanyaan? Konsultasi</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {settings.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
                >
                  WhatsApp: {settings.whatsappDisplay} ↗
                </a>
              )}
            </div>
          </div>

          {/* Right Accordion Column */}
          <div className="space-y-3 lg:col-span-8">
            {faqs.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `${item.id}-panel`;
              const buttonId = `${item.id}-button`;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border bg-white transition-colors ${
                    isOpen
                      ? "border-brand-300 shadow-xs"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                    >
                      <span
                        className={`text-sm font-semibold leading-snug sm:text-base ${
                          isOpen ? "text-brand-700" : "text-slate-900"
                        }`}
                      >
                        {item.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isOpen
                            ? "bg-brand-700 text-white"
                            : "bg-brand-50 text-brand-700"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="border-t border-slate-100 px-5 pt-3.5 pb-5 sm:px-6 sm:pb-6"
                    >
                      <p className="text-sm leading-relaxed text-slate-600">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
