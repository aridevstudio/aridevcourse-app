import { LEARNING_JOURNEY_STEPS } from "../../lib/constants";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function LearningJourney() {
  return (
    <section className="border-b border-slate-800 bg-brand-950 py-16 text-white lg:py-20">
      <Container>
        <SectionHeading
          dark
          kicker="Alur Pembelajaran"
          title="Empat Langkah Terstruktur Mengembangkan Kompetensi Digital"
          description="Proses belajar dirancang sederhana agar pemula hingga profesional dapat langsung menemukan jalur yang tepat."
        />

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {LEARNING_JOURNEY_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-6"
            >
              <div>
                <span className="font-mono text-sm font-semibold tabular-nums text-brand-400">
                  Langkah {item.step}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
