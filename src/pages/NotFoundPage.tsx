import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Container } from "../components/shared/Container";
import { usePageSeo } from "../lib/seo";

interface NotFoundPageProps {
  title?: string;
  description?: string;
}

export function NotFoundPage({
  title = "Halaman Tidak Ditemukan",
  description = "Maaf, halaman yang Anda tuju tidak tersedia atau alamat tautan sudah berubah.",
}: NotFoundPageProps) {
  usePageSeo({
    title,
    description,
    canonicalPath: "/404",
    noIndex: true,
  });

  return (
    <section className="bg-white py-20 lg:py-28">
      <Container>
        <div className="mx-auto max-w-xl text-center">
          <p className="font-mono text-sm font-semibold text-brand-700">404</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            {description}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link
              to="/program"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
            >
              Jelajahi Program
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
