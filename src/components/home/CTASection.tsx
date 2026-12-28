import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Container } from "../shared/Container";

export function CTASection() {
  return (
    <section className="bg-slate-50 py-12 sm:py-16 lg:py-20">
      <Container className="space-y-6">
        <div className="rounded-2xl bg-brand-950 px-6 py-10 text-white sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold text-brand-400 sm:text-sm">
              Siap Melangkah ke Tahap Berikutnya?
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Mulai Belajar dan Bangun Kompetensi Digital Anda.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Pilih kelas reguler, private class 1-on-1, atau konsultasikan
              pelatihan khusus untuk sekolah, kampus, dan tim kerja.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
            <Link
              to="/program"
              className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-500"
            >
              <span>Jelajahi Program</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/kontak"
              className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-slate-600 bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-slate-400 hover:bg-slate-800"
            >
              Konsultasi Sekarang
            </Link>
          </div>
        </div>

        {/* Clean secondary directory to dedicated detail pages */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/private-class"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <span>Private Class 1-on-1</span>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>
          <Link
            to="/pelatihan"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <span>Pelatihan Korporasi & Kampus</span>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>
          <a
            href="https://www.aridevstudio.com/articles"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <span>Artikel & Panduan Karier</span>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </a>
        </div>
      </Container>
    </section>
  );
}
