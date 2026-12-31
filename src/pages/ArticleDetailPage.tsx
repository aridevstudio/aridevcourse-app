import { ArrowLeft } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArticleCard } from "../components/article/ArticleCard";
import { ArtworkThumbnail } from "../components/shared/ArtworkThumbnail";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { SocialShareBar } from "../components/shared/SocialShareBar";
import {
  getPublishedArticleBySlug,
  PUBLISHED_ARTICLES,
} from "../data/articles";
import { useSiteData } from "../context/SiteDataContext";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { formatTanggalIndonesia } from "../lib/utils";
import { NotFoundPage } from "./NotFoundPage";

export function ArticleDetailPage() {
  const { settings } = useSiteData();
  const { slug = "" } = useParams<{ slug: string }>();
  const article = getPublishedArticleBySlug(slug);

  const structuredData = useMemo(() => {
    if (!article) return undefined;
    return [
      buildBreadcrumbSchema([
        { name: "Beranda", path: "/" },
        { name: "Artikel", path: "/artikel" },
        { name: article.title, path: `/artikel/${article.slug}` },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description: article.seo.description,
        datePublished: article.publishedAt,
        author: {
          "@type": "Organization",
          name: article.authorLabel,
        },
        publisher: {
          "@type": "EducationalOrganization",
          name: settings.brandName,
        },
        inLanguage: "id-ID",
      },
    ];
  }, [article, settings.brandName]);

  usePageSeo({
    title: article ? article.seo.title : "Artikel Tidak Ditemukan",
    description: article
      ? article.seo.description
      : "Artikel yang Anda cari tidak tersedia.",
    canonicalPath: article ? `/artikel/${article.slug}` : `/artikel/${slug}`,
    ogType: "article",
    imageUrl: article?.coverImage || undefined,
    noIndex: !article,
    structuredData,
  });

  if (!article) {
    return (
      <NotFoundPage
        title="Artikel Tidak Ditemukan"
        description="Artikel yang Anda cari tidak tersedia atau belum dipublikasikan."
      />
    );
  }

  const relatedArticles = PUBLISHED_ARTICLES.filter(
    (a) => a.id !== article.id
  ).slice(0, 2);

  return (
    <>
      <article className="border-b border-slate-200 bg-white py-12 lg:py-16">
        <Container>
          <div className="mx-auto max-w-3xl">
            <Breadcrumb
              items={[
                { label: "Beranda", to: "/" },
                { label: "Artikel", to: "/artikel" },
                { label: article.title },
              ]}
            />

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-semibold text-brand-700">
                {article.category}
              </span>
              <span aria-hidden="true">·</span>
              <time
                dateTime={article.publishedAt}
                className="font-mono tabular-nums"
              >
                {formatTanggalIndonesia(article.publishedAt)}
              </time>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {article.readTimeMinutes} menit baca
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {article.title}
            </h1>

            <p className="mt-3 text-sm text-slate-500">
              Oleh: <span className="font-medium text-slate-700">{article.authorLabel}</span>
            </p>

            <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
              <ArtworkThumbnail
                src={article.coverImage}
                alt={`Ilustrasi artikel ${article.title}`}
                kicker={article.category}
                title={article.title}
                variant="article"
                accent="indigo"
                aspectClass="aspect-[16/9]"
                priority
              />
            </div>

            <div className="mt-8 space-y-8">
              {article.content.map((section, idx) => (
                <section key={idx} className="space-y-3">
                  {section.heading && (
                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                      {section.heading}
                    </h2>
                  )}
                  {section.paragraphs.map((paragraph, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-base leading-relaxed text-slate-700"
                    >
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}
            </div>

            <div className="mt-10 flex flex-col gap-6 border-t border-slate-200 pt-6 sm:flex-row sm:items-end sm:justify-between">
              <SocialShareBar
                label="Bagikan Artikel"
                title={article.title}
                description={article.seo.description}
                path={`/artikel/${article.slug}`}
                compact
              />
              <Link
                to="/artikel"
                className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Daftar Artikel</span>
              </Link>
            </div>
          </div>
        </Container>
      </article>

      {relatedArticles.length > 0 && (
        <section className="bg-slate-50 py-14 lg:py-16">
          <Container>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Artikel Lainnya
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {relatedArticles.map((item) => (
                <ArticleCard key={item.id} article={item} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
