import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { Container } from "../shared/Container";

export function AboutSection() {
  const { settings } = useSiteData();
  return (
    <section className="border-b border-slate-200 bg-slate-50 py-16 lg:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-brand-700">
              Tentang Kami
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Membangun Kompetensi Digital yang Praktis, Relevan, dan Terjangkau.
            </h2>
            <p className="mt-4 font-mono text-xs font-medium text-slate-500">
              “{settings.tagline}”
            </p>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <p className="text-base leading-relaxed text-slate-600">
              <strong className="font-semibold text-slate-900">
                {settings.brandName}
              </strong>{" "}
              adalah penyedia pendidikan digital dan pelatihan keterampilan
              profesional yang membantu individu, mahasiswa, pelajar, serta
              organisasi mengembangkan kompetensi teknis maupun kemampuan kerja
              modern di era transformasi digital.
            </p>
            <p className="text-base leading-relaxed text-slate-600">
              Berbasis layanan tatap muka di Sukabumi dan sekitarnya serta
              terbuka secara online untuk peserta di seluruh Indonesia, kami
              merancang pembelajaran yang ramah bagi pemula namun tetap terarah
              pada praktik proyek dan kebutuhan nyata industri.
            </p>
            <div className="pt-2">
              <Link
                to="/tentang-kami"
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
              >
                <span>Pelajari Profil & Misi Kami</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
