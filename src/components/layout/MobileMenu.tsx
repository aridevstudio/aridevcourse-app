import { useEffect } from "react";
import { X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { PRIMARY_NAV_LINKS } from "../../lib/constants";
import { PWAInstallButton } from "../shared/PWAInstallButton";
import { TekunaraLogo } from "../shared/TekunaraLogo";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const { settings } = useSiteData();
  const location = useLocation();

  useEffect(() => {
    onClose();
  }, [location.pathname, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi"
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col bg-white pt-[env(safe-area-inset-top)] shadow-xl">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <Link to="/" aria-label={`Beranda ${settings.brandName}`}>
            <TekunaraLogo variant="light" size="sm" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-5 py-6" aria-label="Menu seluler">
          <ul className="space-y-1">
            {PRIMARY_NAV_LINKS.map((item) => {
              if (item.external) {
                return (
                  <li key={item.to}>
                    <a
                      href={item.to}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                    >
                      {item.label}
                    </a>
                  </li>
                );
              }

              if (item.children && item.children.length > 0) {
                const isActive = location.pathname.startsWith(item.to);
                return (
                  <li key={item.to} className="space-y-1">
                    <Link
                      to={item.to}
                      className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-brand-50 text-brand-700"
                          : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      {item.label}
                    </Link>
                    <ul className="ml-3 space-y-0.5 border-l border-slate-200 pl-3">
                      {item.children.map((child) => (
                        <li key={child.to}>
                          <Link
                            to={child.to}
                            onClick={onClose}
                            className="flex min-h-9 items-center rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              }

              const isActive =
                item.to === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-2.5 border-t border-slate-200 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <PWAInstallButton variant="drawer" />
          <Link
            to="/kontak"
            className="flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
          >
            Konsultasi Sekarang
          </Link>
        </div>
      </div>
    </div>
  );
}
