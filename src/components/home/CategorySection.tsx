import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  HARD_SKILL_CATEGORIES,
  SOFT_SKILL_CATEGORIES,
} from "../../data/categories";
import type { LearningPathType } from "../../types/course";
import { CategoryIcon } from "../shared/CategoryIcon";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function CategorySection() {
  const [activePath, setActivePath] = useState<LearningPathType>("hard-skills");

  const activeCategories =
    activePath === "hard-skills"
      ? HARD_SKILL_CATEGORIES
      : SOFT_SKILL_CATEGORIES;

  return (
    <section className="border-b border-slate-200 bg-white py-16 lg:py-20">
      <Container>
        <SectionHeading
          kicker="Kategori Pembelajaran"
          title="Dua Jalur Kompetensi Utama untuk Karier & Bisnis Digital"
          description="Pilih pengembangan keterampilan teknis (Hard Skills) maupun kecakapan profesional dan kepemimpinan (Soft Skills) sesuai target belajar Anda."
          action={
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
              role="tablist"
              aria-label="Pilih jalur kategori pembelajaran"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activePath === "hard-skills"}
                onClick={() => setActivePath("hard-skills")}
                className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                  activePath === "hard-skills"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Hard Skills ({HARD_SKILL_CATEGORIES.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activePath === "soft-skills"}
                onClick={() => setActivePath("soft-skills")}
                className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
                  activePath === "soft-skills"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Soft Skills ({SOFT_SKILL_CATEGORIES.length})
              </button>
            </div>
          }
        />

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeCategories.map((category) => (
            <Link
              key={category.id}
              to={`/kategori/${category.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 transition-colors hover:border-brand-300 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-brand-700 transition-colors group-hover:border-brand-200 group-hover:bg-brand-50">
                    <CategoryIcon name={category.iconName} className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {category.pathType === "hard-skills"
                      ? "Hard Skills"
                      : "Soft Skills"}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-slate-900 transition-colors group-hover:text-brand-700">
                  {category.name}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {category.shortDescription}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                <span>Jelajahi topik</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
