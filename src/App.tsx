import { useEffect, useRef } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { MobileBottomNav } from "./components/layout/MobileBottomNav";
import { Navbar } from "./components/layout/Navbar";
import { OfflineIndicator } from "./components/shared/OfflineIndicator";
import { PWAInstallButton } from "./components/shared/PWAInstallButton";
import { BelajarAuthProvider } from "./context/BelajarAuthContext";
import { SiteDataProvider } from "./context/SiteDataContext";
import { AboutPage } from "./pages/AboutPage";
import { AdminPage } from "./pages/AdminPage";
import { ArticleDetailPage } from "./pages/ArticleDetailPage";
import { ArticlesPage } from "./pages/ArticlesPage";
import { BelajarCatalogPage } from "./pages/BelajarCatalogPage";
import { BelajarDashboardPage } from "./pages/BelajarDashboardPage";
import { BelajarDetailPage } from "./pages/BelajarDetailPage";
import { BelajarPlayerPage } from "./pages/BelajarPlayerPage";
import { CategoryDetailPage } from "./pages/CategoryDetailPage";
import { ContactPage } from "./pages/ContactPage";
import { CourseDetailPage } from "./pages/CourseDetailPage";
import { CoursesPage } from "./pages/CoursesPage";
import { EventDetailPage } from "./pages/EventDetailPage";
import { EventsPage } from "./pages/EventsPage";
import { GalleryPage } from "./pages/GalleryPage";
import { HomePage } from "./pages/HomePage";
import { LegalPage } from "./pages/LegalPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PrivateClassPage } from "./pages/PrivateClassPage";
import { ProgramsPage } from "./pages/ProgramsPage";
import { TrainingPage } from "./pages/TrainingPage";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const win = window as Window & {
      dataLayer?: Record<string, unknown>[];
      gtag?: (...args: unknown[]) => void;
    };
    const timer = window.setTimeout(() => {
      const pagePath = `${pathname}${search}`;
      win.dataLayer?.push({
        event: "page_view",
        page_path: pagePath,
        page_location: window.location.href,
        page_title: document.title,
      });
    }, 60);

    return () => window.clearTimeout(timer);
  }, [pathname, search]);

  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");
  const isPlayerRoute = /^\/belajar\/[^/]+\/play\/?$/.test(pathname);

  if (isAdminRoute) {
    return (
      <>
        <ScrollToTop />
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
        </Routes>
      </>
    );
  }

  if (isPlayerRoute) {
    return (
      <>
        <ScrollToTop />
        <Routes>
          <Route path="/belajar/:slug/play" element={<BelajarPlayerPage />} />
        </Routes>
      </>
    );
  }

  return (
    <>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col bg-slate-50 pb-[calc(4rem+env(safe-area-inset-bottom))] text-slate-900 lg:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Lewati ke konten utama
        </a>

        <Navbar />

        <main id="main-content" className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tentang-kami" element={<AboutPage />} />
            <Route path="/kursus" element={<CoursesPage />} />
            <Route path="/kursus/:slug" element={<CourseDetailPage />} />
            <Route path="/belajar" element={<BelajarCatalogPage />} />
            <Route path="/belajar/dashboard" element={<BelajarDashboardPage />} />
            <Route path="/belajar/:slug" element={<BelajarDetailPage />} />
            <Route path="/program" element={<ProgramsPage />} />
            <Route path="/program/:slug" element={<CourseDetailPage />} />
            <Route path="/kategori/:slug" element={<CategoryDetailPage />} />
            <Route path="/private-class" element={<PrivateClassPage />} />
            <Route path="/pelatihan" element={<TrainingPage />} />
            <Route path="/event" element={<EventsPage />} />
            <Route path="/event/:slug" element={<EventDetailPage />} />
            <Route path="/artikel" element={<ArticlesPage />} />
            <Route path="/artikel/:slug" element={<ArticleDetailPage />} />
            <Route path="/galeri" element={<GalleryPage />} />
            <Route path="/kontak" element={<ContactPage />} />
            <Route
              path="/kebijakan-privasi"
              element={<LegalPage mode="privacy" />}
            />
            <Route
              path="/syarat-ketentuan"
              element={<LegalPage mode="terms" />}
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        <Footer />
        <PWAInstallButton variant="banner" />
        <OfflineIndicator />
        <MobileBottomNav />
      </div>
    </>
  );
}

export default function App() {
  return (
    <SiteDataProvider>
      <BelajarAuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </BelajarAuthProvider>
    </SiteDataProvider>
  );
}
