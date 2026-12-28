import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Article } from "../../types/article";
import { formatTanggalIndonesia } from "../../lib/utils";
import { ArtworkThumbnail } from "../shared/ArtworkThumbnail";

interface ArticleCardProps {
  article: Article;
}

export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-brand-300">
      <Link to={`/artikel/${article.slug}`} className="block overflow-hidden">
        <ArtworkThumbnail
          src={article.coverImage}
          alt={`Ilustrasi artikel ${article.title}`}
          kicker={article.category}
          title={article.title}
          variant="article"
          accent="indigo"
          aspectClass="aspect-[4/3]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-brand-700">{article.category}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt} className="font-mono tabular-nums">
            {formatTanggalIndonesia(article.publishedAt)}
          </time>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {article.readTimeMinutes} menit baca
          </span>
        </div>

        <h3 className="mt-2.5 text-lg font-semibold leading-snug text-slate-900">
          <Link
            to={`/artikel/${article.slug}`}
            className="transition-colors hover:text-brand-700"
          >
            {article.title}
          </Link>
        </h3>

        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {article.excerpt}
        </p>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <Link
            to={`/artikel/${article.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
          >
            <span>Baca Selengkapnya</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
