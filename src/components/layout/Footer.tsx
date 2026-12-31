import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { PRIMARY_NAV_LINKS } from "../../lib/constants";
import { isSafeHttpUrl } from "../../lib/urlSafety";
import { Container } from "../shared/Container";
import { SocialShareBar } from "../shared/SocialShareBar";
import { TekunaraLogo } from "../shared/TekunaraLogo";

export function Footer() {
  const { settings } = useSiteData();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-800 bg-brand-950 text-slate-300">
      <Container className="py-14 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="space-y-4 lg:col-span-4">
            <Link
              to="/"
              aria-label={`Beranda ${settings.brandName}`}
              className="inline-flex transition-opacity hover:opacity-90"
            >
              <TekunaraLogo variant="dark" showTagline size="md" />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Lembaga pendidikan digital dan pengembangan keterampilan
              profesional untuk individu, pelajar, mahasiswa, dan organisasi di{" "}
              {settings.regionFocus}.
            </p>
            <p className="text-sm font-medium text-brand-400">
              “{settings.tagline}”
            </p>
            <SocialShareBar
              label="Bagikan Tekunara"
              title="Tekunara – Kursus & Pelatihan Digital"
              description={settings.tagline}
              path="/"
              variant="dark"
              compact
              className="pt-2"
            />
          </div>

          {/* Quick Navigation */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="text-sm font-semibold text-white">Navigasi</h3>
            <ul className="space-y-2 text-sm">
              {PRIMARY_NAV_LINKS.map((link) => (
                <li key={link.to}>
                  {link.external ? (
                    <a
                      href={link.to}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      to={link.to}
                      className="text-slate-400 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
              <li>
                <Link
                  to="/kontak"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Kontak & Konsultasi
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-sm font-semibold text-white">
              Kategori Pembelajaran
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/kategori/full-stack-development"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Full-Stack Web Development
                </Link>
              </li>
              <li>
                <Link
                  to="/kategori/python-programming"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Python Programming
                </Link>
              </li>
              <li>
                <Link
                  to="/kategori/ui-ux-design"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  UI/UX Design
                </Link>
              </li>
              <li>
                <Link
                  to="/kategori/digital-marketing"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Digital Marketing
                </Link>
              </li>
              <li>
                <Link
                  to="/kategori/public-speaking"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Public Speaking & Soft Skills
                </Link>
              </li>
              <li>
                <Link
                  to="/program"
                  className="font-medium text-brand-400 transition-colors hover:text-brand-300"
                >
                  Lihat Semua Kategori →
                </Link>
              </li>
            </ul>
          </div>

          {/* Official Contact */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-sm font-semibold text-white">
              Informasi Kontak
            </h3>
            <div className="space-y-2.5 text-sm text-slate-400">
              <p>{settings.officialAddress}</p>
              {settings.whatsappNumber && /^\d{6,20}$/.test(settings.whatsappNumber.replace(/\D/g, "")) && (
                <p>
                  <span className="text-slate-300">WhatsApp: </span>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    {settings.whatsappDisplay}
                  </a>
                </p>
              )}
              {settings.contactEmail && (
                <p>
                  <span className="text-slate-300">Email: </span>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="transition-colors hover:text-white"
                  >
                    {settings.contactEmail}
                  </a>
                </p>
              )}
              {isSafeHttpUrl(settings.websiteUrl) && (
                <p>
                  <span className="text-slate-300">Website: </span>
                  <a
                    href={settings.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    {settings.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </a>
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-0.5">
                {settings.instagram && isSafeHttpUrl(settings.instagram) && (
                  <a
                    href={settings.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-slate-300 transition-colors hover:text-white"
                  >
                    Instagram ↗
                  </a>
                )}
                {settings.linkedin && isSafeHttpUrl(settings.linkedin) && (
                  <a
                    href={settings.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-slate-300 transition-colors hover:text-white"
                  >
                    LinkedIn ↗
                  </a>
                )}
              </div>
              <div className="pt-1">
                <Link
                  to="/kontak"
                  className="inline-flex items-center text-sm font-semibold text-brand-400 transition-colors hover:text-brand-300"
                >
                  Buka Halaman Konsultasi →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {settings.legalName}. Seluruh hak cipta dilindungi.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              to="/kebijakan-privasi"
              className="transition-colors hover:text-white"
            >
              Kebijakan Privasi
            </Link>
            <Link
              to="/syarat-ketentuan"
              className="transition-colors hover:text-white"
            >
              Syarat & Ketentuan
            </Link>
            <Link
              to="/admin"
              className="text-slate-500 transition-colors hover:text-white"
            >
              Admin
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
