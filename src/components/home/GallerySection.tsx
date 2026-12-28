import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import {
  LPK_KEN_PORTFOLIO,
  PERSONAL_BRANDING_PORTFOLIO,
  SEMINAR_UIUX_PORTFOLIO,
  WEBINAR_CAREER_GROWTH_PORTFOLIO,
  type GalleryCategory,
  type GalleryItem,
} from "../../data/gallery";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

interface GallerySectionProps {
  showAllLink?: boolean;
  limit?: number;
  compact?: boolean;
}

const FILTER_OPTIONS: ("Semua" | GalleryCategory)[] = [
  "Semua",
  "Portofolio Seminar UI/UX",
  "Kelas Tatap Muka",
  "Workshop & Seminar",
  "Mentoring",
  "Karya & Kolaborasi",
];

function GalleryPicture({
  item,
  className,
}: {
  item: GalleryItem;
  className: string;
}) {
  return (
    <picture>
      {item.webSrc && <source srcSet={item.webSrc} type="image/jpeg" />}
      <img
        src={item.image}
        alt={item.alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        className={className}
      />
    </picture>
  );
}

export function GallerySection({
  showAllLink = true,
  limit,
  compact = false,
}: GallerySectionProps) {
  const { documentation } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<
    "Semua" | GalleryCategory
  >("Semua");
  const [lightboxState, setLightboxState] = useState<{
    items: GalleryItem[];
    index: number;
  } | null>(null);

  const visibleItems = useMemo(() => {
    const baseItems =
      selectedCategory === "Semua"
        ? documentation.filter(
            (item) => item.category !== "Portofolio Seminar UI/UX"
          )
        : documentation.filter((item) => item.category === selectedCategory);
    return typeof limit === "number" ? baseItems.slice(0, limit) : baseItems;
  }, [documentation, selectedCategory, limit]);

  useEffect(() => {
    if (!lightboxState) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxState(null);
      } else if (e.key === "ArrowRight") {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index + 1) % prev.items.length,
              }
            : null
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index - 1 + prev.items.length) % prev.items.length,
              }
            : null
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxState]);

  const activeItem =
    lightboxState && lightboxState.items[lightboxState.index]
      ? lightboxState.items[lightboxState.index]
      : null;

  const portfolioLandscape = SEMINAR_UIUX_PORTFOLIO.photos.filter(
    (p) => p.orientation === "landscape"
  );
  const portfolioPortrait = SEMINAR_UIUX_PORTFOLIO.photos.filter(
    (p) => p.orientation === "portrait"
  );

  const renderLightbox = () =>
    activeItem &&
    lightboxState && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label={activeItem.title}
        onClick={() => setLightboxState(null)}
      >
        <div
          className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold text-brand-400">
                {activeItem.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeItem.location}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-400">
                {lightboxState.index + 1} / {lightboxState.items.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLightboxState(null)}
              aria-label="Tutup pratinjau foto"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative bg-slate-950">
            <picture>
              {activeItem.webSrc && (
                <source srcSet={activeItem.webSrc} type="image/jpeg" />
              )}
              <img
                src={activeItem.image}
                alt={activeItem.alt}
                referrerPolicy="no-referrer"
                className="max-h-[68vh] w-full object-contain"
              />
            </picture>

            {lightboxState.items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index:
                              (prev.index - 1 + prev.items.length) %
                              prev.items.length,
                          }
                        : null
                    )
                  }
                  aria-label="Foto sebelumnya"
                  className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg bg-slate-950/75 text-white transition-colors hover:bg-slate-900"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index + 1) % prev.items.length,
                          }
                        : null
                    )
                  }
                  aria-label="Foto berikutnya"
                  className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg bg-slate-950/75 text-white transition-colors hover:bg-slate-900"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <div className="space-y-1 px-6 py-4">
            <h3 className="text-base font-semibold text-white">
              {activeItem.title}
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              {activeItem.caption}
            </p>
          </div>
        </div>
      </div>
    );

  /* Compact Landing Page Portfolio Summary (2 clean highlights -> full gallery on /galeri) */
  if (compact) {
    const heroPhoto = SEMINAR_UIUX_PORTFOLIO.photos[0];
    return (
      <section
        id="galeri"
        className="border-b border-slate-200 bg-white py-12 sm:py-16 lg:py-20"
      >
        <Container>
          <SectionHeading
            kicker="Portofolio Kegiatan"
            title="Kolaborasi Seminar, Webinar & Pelatihan"
            description="Dokumentasi kegiatan edukasi digital bersama kampus dan komunitas. Klik foto atau buka halaman portofolio untuk melihat seluruh dokumentasi."
            action={
              showAllLink ? (
                <Link
                  to="/galeri"
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  <span>Lihat Semua Dokumentasi</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : undefined
            }
          />

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Portfolio Card 1: Seminar Nasional UI/UX Desain */}
            <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() =>
                  setLightboxState({
                    items: SEMINAR_UIUX_PORTFOLIO.photos,
                    index: 0,
                  })
                }
                aria-label={`Perbesar dokumentasi ${SEMINAR_UIUX_PORTFOLIO.title}`}
                className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <GalleryPicture
                  item={heroPhoto}
                  className="h-full w-full object-cover object-[50%_42%] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    <span className="font-semibold text-brand-700">
                      Seminar Nasional
                    </span>{" "}
                    ·{" "}
                    <span className="font-mono tabular-nums">
                      {SEMINAR_UIUX_PORTFOLIO.dateLabel}
                    </span>
                  </p>
                  <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">
                    {SEMINAR_UIUX_PORTFOLIO.title}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {SEMINAR_UIUX_PORTFOLIO.summary}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs">
                  <span className="text-slate-500">
                    6 Foto · {SEMINAR_UIUX_PORTFOLIO.speaker}
                  </span>
                  <Link
                    to="/galeri"
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Lihat Dokumentasi →
                  </Link>
                </div>
              </div>
            </article>

            {/* Portfolio Card 2: Webinar Career Growth */}
            <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() =>
                  setLightboxState({
                    items: [WEBINAR_CAREER_GROWTH_PORTFOLIO.poster],
                    index: 0,
                  })
                }
                aria-label={`Perbesar poster ${WEBINAR_CAREER_GROWTH_PORTFOLIO.title}`}
                className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <GalleryPicture
                  item={WEBINAR_CAREER_GROWTH_PORTFOLIO.poster}
                  className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    <span className="font-semibold text-brand-700">
                      {WEBINAR_CAREER_GROWTH_PORTFOLIO.kicker}
                    </span>{" "}
                    ·{" "}
                    <span className="font-mono tabular-nums">
                      {WEBINAR_CAREER_GROWTH_PORTFOLIO.dateLabel}
                    </span>
                  </p>
                  <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.title}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.summary}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs">
                  <span className="text-slate-500">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.speaker} · GDG Bandung
                  </span>
                  <Link
                    to={`/event/${WEBINAR_CAREER_GROWTH_PORTFOLIO.eventSlug}`}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Detail Arsip →
                  </Link>
                </div>
              </div>
            </article>

            {/* Portfolio Card 3: Seminar Personal Branding */}
            <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() =>
                  setLightboxState({
                    items: [PERSONAL_BRANDING_PORTFOLIO.photo],
                    index: 0,
                  })
                }
                aria-label={`Perbesar foto ${PERSONAL_BRANDING_PORTFOLIO.title}`}
                className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <GalleryPicture
                  item={PERSONAL_BRANDING_PORTFOLIO.photo}
                  className="h-full w-full object-cover object-[50%_40%] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    <span className="font-semibold text-brand-700">
                      {PERSONAL_BRANDING_PORTFOLIO.kicker}
                    </span>{" "}
                    · <span>{PERSONAL_BRANDING_PORTFOLIO.eventTitle}</span>
                  </p>
                  <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">
                    {PERSONAL_BRANDING_PORTFOLIO.title}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {PERSONAL_BRANDING_PORTFOLIO.summary}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs">
                  <span className="text-slate-500">Pemateri: Aji Ramdani</span>
                  <Link
                    to={`/event/${PERSONAL_BRANDING_PORTFOLIO.eventSlug}`}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Detail Arsip →
                  </Link>
                </div>
              </div>
            </article>

            {/* Portfolio Card 4: Pelatihan UI/UX Desain LPK KEN */}
            <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() =>
                  setLightboxState({
                    items: [LPK_KEN_PORTFOLIO.photo],
                    index: 0,
                  })
                }
                aria-label={`Perbesar foto ${LPK_KEN_PORTFOLIO.title}`}
                className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <GalleryPicture
                  item={LPK_KEN_PORTFOLIO.photo}
                  className="h-full w-full object-cover object-[50%_64%] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    <span className="font-semibold text-brand-700">
                      {LPK_KEN_PORTFOLIO.kicker}
                    </span>{" "}
                    ·{" "}
                    <span className="font-mono tabular-nums">
                      {LPK_KEN_PORTFOLIO.dateLabel}
                    </span>
                  </p>
                  <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">
                    {LPK_KEN_PORTFOLIO.title}
                  </h3>
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {LPK_KEN_PORTFOLIO.summary}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs">
                  <span className="text-slate-500">
                    Instruktur: Aji Ramdani · LPK KEN
                  </span>
                  <Link
                    to={`/event/${LPK_KEN_PORTFOLIO.eventSlug}`}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Detail Arsip →
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </Container>
        {renderLightbox()}
      </section>
    );
  }

  /* Full Portfolio & Gallery Mode (/galeri) */
  return (
    <section
      id="galeri"
      className="border-b border-slate-200 bg-slate-50 py-14 lg:py-20"
    >
      <Container>
        <SectionHeading
          kicker="Portofolio & Galeri Kegiatan"
          title="Dokumentasi Seminar Nasional, Webinar, dan Workshop"
          description="Rekam jejak nyata kolaborasi edukasi digital ARIDEV STUDIO CREATIVE bersama komunitas teknologi, kampus, dan mitra industri."
          action={
            showAllLink ? (
              <Link
                to="/galeri"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                <span>Buka Halaman Portofolio</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : undefined
          }
        />

        {/* Featured Portfolio Showcase 1: Seminar Nasional Hybrid UI/UX Desain */}
        <article className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                <span className="font-semibold text-brand-700">
                  {SEMINAR_UIUX_PORTFOLIO.kicker}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {SEMINAR_UIUX_PORTFOLIO.dateLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{SEMINAR_UIUX_PORTFOLIO.location}</span>
                <span aria-hidden="true">·</span>
                <span>{SEMINAR_UIUX_PORTFOLIO.roleLabel}</span>
              </div>

              <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {SEMINAR_UIUX_PORTFOLIO.title}
              </h3>

              <p className="text-sm font-medium text-slate-700">
                Tema: “{SEMINAR_UIUX_PORTFOLIO.theme}”
              </p>

              <p className="text-sm leading-relaxed text-slate-600">
                {SEMINAR_UIUX_PORTFOLIO.summary}
              </p>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-slate-500">
                <span>
                  Pemateri:{" "}
                  <strong className="font-semibold text-slate-800">
                    {SEMINAR_UIUX_PORTFOLIO.speaker}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>{SEMINAR_UIUX_PORTFOLIO.partners}</span>
              </div>
            </div>

            <Link
              to={`/event/${SEMINAR_UIUX_PORTFOLIO.eventSlug}`}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:border-brand-700 hover:bg-brand-700 hover:text-white"
            >
              <span>Detail Arsip Seminar</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* 2 Landscape Highlights (4:3) */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {portfolioLandscape.map((photo) => {
              const photoIndex = SEMINAR_UIUX_PORTFOLIO.photos.findIndex(
                (p) => p.id === photo.id
              );
              return (
                <figure
                  key={photo.id}
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState({
                        items: SEMINAR_UIUX_PORTFOLIO.photos,
                        index: photoIndex >= 0 ? photoIndex : 0,
                      })
                    }
                    aria-label={`Perbesar dokumentasi ${photo.title}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                  >
                    <GalleryPicture
                      item={photo}
                      className={`h-full w-full object-cover ${
                        photo.objectPosition ?? "object-center"
                      } transition-transform duration-300 group-hover:scale-[1.03]`}
                    />
                    <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Expand className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                  <figcaption className="p-4">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {photo.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {photo.caption}
                    </p>
                  </figcaption>
                </figure>
              );
            })}
          </div>

          {/* 4 Portrait Documentation Shots (3:4) */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {portfolioPortrait.map((photo) => {
              const photoIndex = SEMINAR_UIUX_PORTFOLIO.photos.findIndex(
                (p) => p.id === photo.id
              );
              return (
                <figure
                  key={photo.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState({
                        items: SEMINAR_UIUX_PORTFOLIO.photos,
                        index: photoIndex >= 0 ? photoIndex : 0,
                      })
                    }
                    aria-label={`Perbesar dokumentasi ${photo.title}`}
                    className="relative aspect-[3/4] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                  >
                    <GalleryPicture
                      item={photo}
                      className={`h-full w-full object-cover ${
                        photo.objectPosition ?? "object-[50%_24%]"
                      } transition-transform duration-300 group-hover:scale-[1.03]`}
                    />
                    <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Expand className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                  <figcaption className="flex-1 p-4">
                    <h4 className="text-sm font-semibold leading-snug text-slate-900">
                      {photo.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {photo.caption}
                    </p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </article>

        {/* Featured Portfolio Showcase 2: Webinar Belajar Sambil Beramal Season 6 */}
        <article className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col md:flex-row">
            <button
              type="button"
              onClick={() =>
                setLightboxState({
                  items: [WEBINAR_CAREER_GROWTH_PORTFOLIO.poster],
                  index: 0,
                })
              }
              aria-label={`Perbesar poster ${WEBINAR_CAREER_GROWTH_PORTFOLIO.title}`}
              className="group relative aspect-[4/5] w-full shrink-0 overflow-hidden border-b border-slate-200 bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 md:w-72 md:border-r md:border-b-0 lg:w-80"
            >
              <GalleryPicture
                item={WEBINAR_CAREER_GROWTH_PORTFOLIO.poster}
                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Expand className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                  <span className="font-semibold text-brand-700">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.kicker}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.dateLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.timeLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{WEBINAR_CAREER_GROWTH_PORTFOLIO.formatLabel}</span>
                </div>

                <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {WEBINAR_CAREER_GROWTH_PORTFOLIO.title}
                </h3>

                <p className="text-sm font-medium text-slate-700">
                  {WEBINAR_CAREER_GROWTH_PORTFOLIO.tagline}
                </p>

                <p className="text-sm leading-relaxed text-slate-600">
                  {WEBINAR_CAREER_GROWTH_PORTFOLIO.summary}
                </p>

                <div className="space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Pembicara:
                    </strong>{" "}
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.speaker} ·{" "}
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.speakerRole}
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Penyelenggara:
                    </strong>{" "}
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.organizers}
                  </p>
                  <p className="text-slate-500">
                    {WEBINAR_CAREER_GROWTH_PORTFOLIO.supporters}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={`/event/${WEBINAR_CAREER_GROWTH_PORTFOLIO.eventSlug}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:border-brand-700 hover:bg-brand-700 hover:text-white"
                >
                  <span>Detail Arsip Webinar</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* Featured Portfolio Showcase 3: Seminar Personal Branding Family Gathering */}
        <article className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col md:flex-row">
            <button
              type="button"
              onClick={() =>
                setLightboxState({
                  items: [PERSONAL_BRANDING_PORTFOLIO.photo],
                  index: 0,
                })
              }
              aria-label={`Perbesar foto ${PERSONAL_BRANDING_PORTFOLIO.title}`}
              className="group relative aspect-[4/3] w-full shrink-0 overflow-hidden border-b border-slate-200 bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 md:w-80 md:border-r md:border-b-0 lg:w-96"
            >
              <GalleryPicture
                item={PERSONAL_BRANDING_PORTFOLIO.photo}
                className="h-full w-full object-cover object-[50%_40%] transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Expand className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                  <span className="font-semibold text-brand-700">
                    {PERSONAL_BRANDING_PORTFOLIO.kicker}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{PERSONAL_BRANDING_PORTFOLIO.eventTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{PERSONAL_BRANDING_PORTFOLIO.location}</span>
                </div>

                <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {PERSONAL_BRANDING_PORTFOLIO.title}
                </h3>

                <p className="text-sm leading-relaxed text-slate-600">
                  {PERSONAL_BRANDING_PORTFOLIO.summary}
                </p>

                <div className="border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Pemateri:
                    </strong>{" "}
                    {PERSONAL_BRANDING_PORTFOLIO.speaker}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={`/event/${PERSONAL_BRANDING_PORTFOLIO.eventSlug}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:border-brand-700 hover:bg-brand-700 hover:text-white"
                >
                  <span>Detail Arsip Kegiatan</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* Featured Portfolio Showcase 4: Pelatihan UI/UX Desain LPK KEN */}
        <article className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col md:flex-row">
            <button
              type="button"
              onClick={() =>
                setLightboxState({
                  items: [LPK_KEN_PORTFOLIO.photo],
                  index: 0,
                })
              }
              aria-label={`Perbesar foto ${LPK_KEN_PORTFOLIO.title}`}
              className="group relative aspect-[4/3] w-full shrink-0 overflow-hidden border-b border-slate-200 bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 md:w-80 md:border-r md:border-b-0 lg:w-96"
            >
              <GalleryPicture
                item={LPK_KEN_PORTFOLIO.photo}
                className="h-full w-full object-cover object-[50%_64%] transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Expand className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                  <span className="font-semibold text-brand-700">
                    {LPK_KEN_PORTFOLIO.kicker}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {LPK_KEN_PORTFOLIO.dateLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{LPK_KEN_PORTFOLIO.location}</span>
                </div>

                <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {LPK_KEN_PORTFOLIO.title}
                </h3>

                <p className="text-sm leading-relaxed text-slate-600">
                  {LPK_KEN_PORTFOLIO.summary}
                </p>

                <div className="space-y-1 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Instruktur:
                    </strong>{" "}
                    {LPK_KEN_PORTFOLIO.speaker}
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Penyelenggara:
                    </strong>{" "}
                    {LPK_KEN_PORTFOLIO.organizer}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={`/event/${LPK_KEN_PORTFOLIO.eventSlug}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:border-brand-700 hover:bg-brand-700 hover:text-white"
                >
                  <span>Detail Arsip Pelatihan</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* Category Filter Tabs for Studio & Activity Gallery */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
            role="group"
            aria-label="Filter kategori galeri"
          >
            {FILTER_OPTIONS.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setLightboxState(null);
                }}
                className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === category
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500">
            Menampilkan{" "}
            <strong className="font-mono font-semibold tabular-nums text-slate-900">
              {visibleItems.length}
            </strong>{" "}
            dokumentasi
          </p>
        </div>

        {/* Gallery Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item, idx) => (
            <figure
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-brand-300"
            >
              <button
                type="button"
                onClick={() =>
                  setLightboxState({ items: visibleItems, index: idx })
                }
                aria-label={`Perbesar foto ${item.title}`}
                className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <GalleryPicture
                  item={item}
                  className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
                    item.orientation === "portrait" && !item.objectPosition
                      ? "object-contain p-2"
                      : `object-cover ${item.objectPosition ?? "object-center"}`
                  }`}
                />
                <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>

              <figcaption className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-brand-700">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.location}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.caption}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>

      {renderLightbox()}
    </section>
  );
}
