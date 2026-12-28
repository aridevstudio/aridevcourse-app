import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { LEARNING_METHODS } from "../../lib/constants";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function LearningMethods() {
  return (
    <section className="border-b border-slate-200 bg-white py-16 lg:py-20">
      <Container>
        <SectionHeading
          kicker="Metode Pembelajaran"
          title="Format Belajar Fleksibel Sesuai Ritme & Kebutuhan"
          description="Mulai dari kelas reguler, private class yang dipersonalisasi, hingga pelatihan khusus bagi perusahaan dan instansi pendidikan."
          action={
            <div className="flex flex-wrap gap-3">
              <Link
                to="/private-class"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
              >
                <span>Tentang Private Class</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          }
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {LEARNING_METHODS.map((method) => (
            <div
              key={method.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
            >
              <div>
                <span className="font-mono text-xs font-semibold text-brand-700 tabular-nums">
                  {method.index}.
                </span>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  {method.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {method.summary}
                </p>
              </div>
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <strong className="font-medium text-slate-700">Cocok untuk:</strong>{" "}
                {method.audience}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
