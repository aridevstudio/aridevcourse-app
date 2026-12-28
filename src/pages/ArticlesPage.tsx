import { useMemo, useState } from "react";
import { ArticleCard } from "../components/article/ArticleCard";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { PUBLISHED_ARTICLES } from "../data/articles";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

export function ArticlesPage() {
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  usePageSeo({
    title: "Artikel & Panduan Belajar Digital",
    description:
      "Kumpulan artikel edukasi pemrograman, strategi belajar web development, pengembangan soft skills, dan literasi digital dari ARIDEV STUDIO CREATIVE.",
    canonicalPath: "/artikel",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Artikel", path: "/artikel" },
    ]),
  });

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(PUBLISHED_ARTICLES.map((a) => a.category))
    );
    return ["Semua", ...unique];
  }, []);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === "Semua") return PUBLISHED_ARTICLES;
    return PUBLISHED_ARTICLES.filter((a) => a.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-14">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Artikel" }]}
          />
          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-semibold text-brand-700">
              Artikel & Wawasan Edukasi
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Panduan Belajar, Teknologi, dan Pengembangan Karier
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Bacaan terstruktur untuk membantu pelajar, mahasiswa, dan
              profesional memahami dunia digital secara praktis.
            </p>
          </div>
        </Container>
      </section>

      <section className="bg-slate-50 py-12 lg:py-16">
        <Container className="space-y-8">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
            role="group"
            aria-label="Filter kategori artikel"
          >
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
