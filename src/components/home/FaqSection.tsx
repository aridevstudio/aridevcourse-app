import { useEffect, useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { Container } from "../shared/Container";
import { Skeleton, SkeletonStatus } from "../shared/Skeleton";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export function FaqSection() {
  const { faqs, settings, isLoaded } = useSiteData();
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && faqs.length > 0 && openId === null) {
      setOpenId(faqs[0].id);
    }
  }, [isLoaded, faqs, openId]);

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
            {!isLoaded ? (
              <SkeletonStatus label="Memuat daftar FAQ..." className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200 bg-white px-5 py-4 sm:px-6 sm:py-5"
                  >
                    <Skeleton className="h-5 w-4/5" />
                  </div>
                ))}
              </SkeletonStatus>
            ) : faqs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  Belum ada pertanyaan FAQ yang dipublikasikan.
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Hubungi tim kami melalui halaman konsultasi jika Anda membutuhkan informasi program lebih lanjut.
                </p>
              </div>
            ) : (
              faqs.map((item) => {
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
            })
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
