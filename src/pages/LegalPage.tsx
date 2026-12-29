import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { useSiteData } from "../context/SiteDataContext";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

interface LegalPageProps {
  mode: "privacy" | "terms";
}

export function LegalPage({ mode }: LegalPageProps) {
  const { settings } = useSiteData();
  const isPrivacy = mode === "privacy";
  const title = isPrivacy ? "Kebijakan Privasi" : "Syarat & Ketentuan";
  const path = isPrivacy ? "/kebijakan-privasi" : "/syarat-ketentuan";

  usePageSeo({
    title,
    description: `${title} layanan pendidikan digital dan pelatihan ${settings.brandName}.`,
    canonicalPath: path,
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: title, path },
    ]),
  });

  return (
    <section className="bg-white py-12 lg:py-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Breadcrumb items={[{ label: "Beranda", to: "/" }, { label: title }]} />
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {settings.brandName} · Dokumen informasi layanan
          </p>

          {isPrivacy ? (
            <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
              <section className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  1. Pengumpulan Informasi
                </h2>
                <p>
                  Informasi yang Anda tuliskan pada formulir konsultasi—seperti
                  nama, alamat email, nomor kontak, dan preferensi program—hanya
                  digunakan untuk menanggapi pertanyaan serta menyusun rencana
                  keikutsertaan kursus atau pelatihan.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  2. Penggunaan & Perlindungan Data
                </h2>
                <p>
                  {settings.brandName} tidak menjual atau membagikan data
                  pribadi calon peserta kepada pihak ketiga untuk keperluan
                  iklan yang tidak berkaitan dengan layanan edukasi kami.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  3. Pembaruan Kebijakan
                </h2>
                <p>
                  Ketentuan privasi ini dapat diperbarui sewaktu-waktu seiring
                  pengembangan saluran pendaftaran resmi dan fitur pembelajaran.
                </p>
              </section>
            </div>
          ) : (
            <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
              <section className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  1. Informasi Program & Silabus
                </h2>
                <p>
                  Materi, durasi, serta format kelas yang ditampilkan pada situs
                  ini berfungsi sebagai panduan program. Penyesuaian jadwal,
                  biaya resmi, dan rincian silabus dikonfirmasi bersama calon
                  peserta sebelum kelas dimulai.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  2. Keikutsertaan Event & Workshop
                </h2>
                <p>
                  Pendaftaran seminar, webinar, dan workshop berlaku sesuai
                  status kegiatan dan kuota yang diumumkan secara resmi oleh
                  penyelenggara.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  3. Hak Kekayaan Intelektual
                </h2>
                <p>
                  Seluruh materi pembelajaran, modul, dan artikel yang
                  dipublikasikan oleh {settings.brandName} ditujukan untuk
                  kepentingan belajar peserta dan tidak diperkenankan untuk
                  diperjualbelikan ulang tanpa izin tertulis.
                </p>
              </section>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
