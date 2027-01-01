import { BookOpen, CalendarDays, Home, PlayCircle, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

interface TabItem {
  label: string;
  to: string;
  icon: typeof Home;
  match: (pathname: string) => boolean;
}

const MOBILE_TABS: TabItem[] = [
  {
    label: "Beranda",
    to: "/",
    icon: Home,
    match: (pathname) => pathname === "/",
  },
  {
    label: "Kursus",
    to: "/kursus",
    icon: BookOpen,
    match: (pathname) =>
      pathname.startsWith("/kursus") ||
      pathname.startsWith("/program") ||
      pathname.startsWith("/kategori"),
  },
  {
    label: "Belajar",
    to: "/belajar",
    icon: PlayCircle,
    match: (pathname) =>
      pathname.startsWith("/belajar") &&
      !pathname.startsWith("/belajar/dashboard"),
  },
  {
    label: "Event",
    to: "/event",
    icon: CalendarDays,
    match: (pathname) => pathname.startsWith("/event"),
  },
  {
    label: "Saya",
    to: "/belajar/dashboard",
    icon: User,
    match: (pathname) => pathname.startsWith("/belajar/dashboard"),
  },
];

export function MobileBottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navigasi aplikasi mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-stretch">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors active:bg-slate-100 ${
                active ? "text-brand-700" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-3 h-0.5 rounded-b-full bg-brand-700"
                />
              )}
              <Icon
                className={`h-5 w-5 ${active ? "stroke-[2.4]" : "stroke-[1.9]"}`}
                aria-hidden="true"
              />
              <span
                className={`text-[11px] leading-none ${
                  active ? "font-bold" : "font-medium"
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
