import { WHY_CHOOSE_US_ITEMS } from "../../lib/constants";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function WhyChooseUs() {
  return (
    <section className="border-b border-slate-200 bg-white py-16 lg:py-20">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              kicker="Mengapa Memilih Kami"
              title="Pendekatan Belajar yang Terarah pada Keterampilan Nyata"
              description="Setiap program di ARIDEV STUDIO CREATIVE menekankan pemahaman konsep yang kuat, praktik langsung, dan pendampingan berkelanjutan."
            />
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-7">
            {WHY_CHOOSE_US_ITEMS.map((item) => (
              <div
                key={item.number}
                className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-6"
              >
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-brand-700">
                  {item.number}.
                </span>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
