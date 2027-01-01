import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Menu } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { PRIMARY_NAV_LINKS } from "../../lib/constants";
import { Container } from "../shared/Container";
import { PWAInstallButton } from "../shared/PWAInstallButton";
import { TekunaraLogo } from "../shared/TekunaraLogo";
import { MobileMenu } from "./MobileMenu";

export function Navbar() {
  const { settings } = useSiteData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const location = useLocation();

  const handleClose = useCallback(() => {
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!openDropdown) return;
    const handleOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openDropdown]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
        <Container>
          <div className="flex h-16 items-center justify-between gap-4 lg:gap-6">
            {/* Zone 1: Brand Logo */}
            <Link
              to="/"
              aria-label={`Beranda ${settings.brandName}`}
              className="flex shrink-0 items-center py-1"
            >
              <TekunaraLogo variant="light" size="sm" />
            </Link>

            {/* Zone 2: Clean single-line text navigation links */}
            <nav
              ref={navRef}
              className="hidden items-center gap-3.5 text-[13px] font-medium text-slate-600 lg:flex xl:gap-5 xl:text-sm"
              aria-label="Navigasi utama"
            >
              {PRIMARY_NAV_LINKS.map((item) => {
                if (item.external) {
                  return (
                    <a
                      key={item.to}
                      href={item.to}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative shrink-0 whitespace-nowrap py-1 text-slate-600 transition-colors hover:text-slate-900"
                    >
                      {item.label}
                    </a>
                  );
                }

                if (item.children && item.children.length > 0) {
                  const isDropdownOpen = openDropdown === item.to;
                  const isActive = location.pathname.startsWith(item.to);

                  return (
                    <div
                      key={item.to}
                      className="relative"
                      onMouseEnter={() => setOpenDropdown(item.to)}
                      onMouseLeave={() => setOpenDropdown(null)}
                    >
                      <button
                        type="button"
                        aria-expanded={isDropdownOpen}
                        aria-haspopup="true"
                        onClick={() =>
                          setOpenDropdown((prev) =>
                            prev === item.to ? null : item.to
                          )
                        }
                        className={`relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap py-1 transition-colors hover:text-slate-900 ${
                          isActive
                            ? "font-semibold text-brand-700"
                            : "text-slate-600"
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            isDropdownOpen ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-brand-700"
                          />
                        )}
                      </button>

                      {isDropdownOpen && (
                        <div className="absolute top-full left-0 z-50 w-64 pt-2.5">
                          <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                            {item.children.map((child) => (
                              <Link
                                key={child.to}
                                to={child.to}
                                onClick={() => setOpenDropdown(null)}
                                className="block rounded-lg px-3.5 py-2.5 transition-colors hover:bg-brand-50"
                              >
                                <span className="block text-sm font-semibold text-slate-900">
                                  {child.label}
                                </span>
                                {child.description && (
                                  <span className="mt-0.5 block text-xs text-slate-500">
                                    {child.description}
                                  </span>
                                )}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                const isActive =
                  item.to === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(item.to);

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative shrink-0 whitespace-nowrap py-1 transition-colors hover:text-slate-900 ${
                      isActive
                        ? "font-semibold text-brand-700"
                        : "text-slate-600"
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-brand-700"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Zone 3: Primary CTA + Mobile trigger */}
            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
              <PWAInstallButton variant="navbar" className="hidden sm:inline-flex" />
              <Link
                to="/kontak"
                className="hidden shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-800 sm:inline-flex xl:px-4 xl:text-sm"
              >
                Konsultasi
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                aria-expanded={mobileOpen}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Container>
      </header>
      <MobileMenu isOpen={mobileOpen} onClose={handleClose} />
    </>
  );
}
