import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PUBLISHED_ARTICLES } from "../../data/articles";
import { ArticleCard } from "../article/ArticleCard";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function BlogSection() {
  const recentArticles = PUBLISHED_ARTICLES.slice(0, 3);

  return (
    <section className="border-b border-slate-200 bg-slate-50 py-16 lg:py-20">
      <Container>
        <SectionHeading
          kicker="Artikel & Wawasan"
          title="Bacaan Edukatif Seputar Teknologi dan Karier Digital"
          description="Panduan belajar terstruktur, tips pengembangan keterampilan, dan wawasan literasi digital bagi pemula maupun profesional."
          action={
            <Link
              to="/artikel"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
            >
              <span>Lihat Semua Artikel</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {recentArticles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      </Container>
    </section>
  );
}
