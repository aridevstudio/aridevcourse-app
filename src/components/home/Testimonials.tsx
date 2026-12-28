import { MessageSquareQuote } from "lucide-react";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export interface VerifiedTestimonial {
  id: string;
  name: string;
  role: string;
  organization: string;
  program: string;
  quote: string;
  isVerified: boolean;
}

/**
 * Only verified student testimonials may be added here.
 * Do not add fabricated reviews or identities.
 */
export const VERIFIED_TESTIMONIALS: VerifiedTestimonial[] = [];

export function Testimonials() {
  const verifiedList = VERIFIED_TESTIMONIALS.filter((t) => t.isVerified);

  return (
    <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-16">
      <Container>
        <SectionHeading
          kicker="Umpan Balik Peserta"
          title="Suara Alumni & Mitra Pelatihan"
          description="Komitmen kami terhadap transparansi: bagian ini hanya menampilkan ulasan yang telah diverifikasi langsung bersama peserta atau instansi."
        />

        {verifiedList.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {verifiedList.map((item) => (
              <blockquote
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <p className="text-sm leading-relaxed text-slate-700">
                  “{item.quote}”
                </p>
                <footer className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.role} · {item.organization}
                  </p>
                  <p className="mt-1 text-xs font-medium text-brand-700">
                    Program: {item.program}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        ) : (
          <div className="mt-8 flex flex-col items-start gap-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Belum Ada Testimoni Terverifikasi yang Dipublikasikan
              </p>
              <p className="text-sm leading-relaxed text-slate-600">
                ARIDEV STUDIO CREATIVE tidak mempublikasikan ulasan fiktif.
                Umpan balik resmi dari alumni dan mitra pelatihan akan ditampilkan
                di sini setelah dikonfirmasi oleh pemilik program.
              </p>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
