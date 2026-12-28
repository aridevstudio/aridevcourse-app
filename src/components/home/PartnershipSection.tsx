import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PARTNERSHIP_TARGETS } from "../../lib/constants";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function PartnershipSection() {
  return (
    <section className="border-b border-slate-200 bg-white py-16 lg:py-20">
      <Container>
        <SectionHeading
          kicker="Kemitraan & Pelatihan Institusi"
          title="Kolaborasi untuk Meningkatkan Kompetensi Digital."
          description="Kami terbuka bekerja sama dengan berbagai lembaga pendidikan, pemerintahan, dunia usaha, dan komunitas untuk menyelenggarakan pelatihan yang sesuai kebutuhan."
          action={
            <Link
              to="/pelatihan"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
            >
              <span>Diskusikan Kebutuhan Pelatihan</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PARTNERSHIP_TARGETS.map((partner) => (
            <div
              key={partner.title}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-6"
            >
              <h3 className="text-base font-semibold text-slate-900">
                {partner.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {partner.description}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
