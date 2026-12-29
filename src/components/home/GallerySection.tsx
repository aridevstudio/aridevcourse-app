import { ArrowRight, ChevronLeft, ChevronRight, Expand, ImageOff, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import type { GalleryCategory, GalleryItem } from "../../data/gallery";
import type { DocumentationRecord } from "../../lib/api";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";
import { PublicCatalogSkeleton, Skeleton, SkeletonStatus } from "../shared/Skeleton";

interface GallerySectionProps {
  showAllLink?: boolean;
  limit?: number;
  compact?: boolean;
}

const DEFAULT_CATEGORIES: GalleryCategory[] = [
  "Portofolio Seminar UI/UX",
  "Kelas Tatap Muka",
  "Workshop & Seminar",
  "Mentoring",
  "Karya & Kolaborasi",
];

function resolveObjectPositionClass(pos?: string): string {
  if (!pos) return "object-center";
  if (pos.startsWith("object-")) return pos;
  switch (pos) {
    case "top":
      return "object-top";
    case "bottom":
      return "object-bottom";
    case "left":
      return "object-left";
    case "right":
      return "object-right";
    default:
      return "object-center";
  }
}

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
        src={item.webSrc || item.image}
        alt={item.alt || item.title}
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
  const { documentation, isLoaded } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [lightboxState, setLightboxState] = useState<{
    items: DocumentationRecord[];
    index: number;
  } | null>(null);

  const filterOptions = useMemo(() => {
    const dynamicCats = documentation
      .map((item) => item.category)
      .filter((cat): cat is GalleryCategory => Boolean(cat));
    const uniqueCats = Array.from(new Set([...DEFAULT_CATEGORIES, ...dynamicCats]));
    return ["Semua", ...uniqueCats];
  }, [documentation]);

  const sortedDocumentation = useMemo(() => {
    return [...documentation].sort(
      (a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)
    );
  }, [documentation]);

  const compactItems = useMemo(() => {
    const featured = sortedDocumentation.filter((item) => item.isFeatured);
    const source = featured.length > 0 ? featured : sortedDocumentation;
    return source.slice(0, typeof limit === "number" ? limit : 4);
  }, [sortedDocumentation, limit]);

  const visibleItems = useMemo(() => {
    const baseItems =
      selectedCategory === "Semua"
        ? sortedDocumentation
        : sortedDocumentation.filter((item) => item.category === selectedCategory);
    return typeof limit === "number" ? baseItems.slice(0, limit) : baseItems;
  }, [sortedDocumentation, selectedCategory, limit]);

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
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold text-brand-400">
                {activeItem.category}
              </span>
              {activeItem.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.location}</span>
                </>
              )}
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
                src={activeItem.webSrc || activeItem.image}
                alt={activeItem.alt || activeItem.title}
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
            {activeItem.caption && (
              <p className="text-sm leading-relaxed text-slate-300">
                {activeItem.caption}
              </p>
            )}
          </div>
        </div>
      </div>
    );

  /* Compact Landing Page Portfolio Summary (synced with Admin Dokumentasi) */
  if (compact) {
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

          {!isLoaded ? (
            <SkeletonStatus
              label="Memuat portofolio dokumentasi..."
              className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2"
            >
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <Skeleton className="aspect-[16/10] w-full rounded-none" />
                  <div className="space-y-2.5 p-5 sm:p-6">
                    <Skeleton className="h-3 w-40" />
                    <Skeleton className="h-5 w-4/5" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </div>
              ))}
            </SkeletonStatus>
          ) : compactItems.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {compactItems.map((item, idx) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxState({
                        items: compactItems,
                        index: idx,
                      })
                    }
                    aria-label={`Perbesar dokumentasi ${item.title}`}
                    className="group relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                  >
                    <GalleryPicture
                      item={item}
                      className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
                        item.orientation === "portrait" &&
                        (!item.objectPosition || item.objectPosition === "center")
                          ? "object-contain p-2"
                          : `object-cover ${resolveObjectPositionClass(item.objectPosition)}`
                      }`}
                    />
                    <span className="absolute right-3 bottom-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Expand className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500">
                        <span className="font-semibold text-brand-700">
                          {item.category}
                        </span>
                        {item.dateLabel && (
                          <>
                            {" · "}
                            <span className="font-mono tabular-nums">
                              {item.dateLabel}
                            </span>
                          </>
                        )}
                      </p>
                      <h3 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">
                        {item.title}
                      </h3>
                      {item.caption && (
                        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {item.caption}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs">
                      <span className="text-slate-500">
                        {item.location || "ARIDEV STUDIO CREATIVE"}
                      </span>
                      {item.eventSlug ? (
                        <Link
                          to={`/event/${item.eventSlug}`}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          Detail Arsip →
                        </Link>
                      ) : (
                        <Link
                          to="/galeri"
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          Lihat Dokumentasi →
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
              <ImageOff className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Belum ada dokumentasi kegiatan yang dipublikasikan.
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Dokumentasi seminar, webinar, dan kelas tatap muka akan tampil di sini setelah ditambahkan melalui panel Admin.
              </p>
            </div>
          )}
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

        {/* Category Filter Tabs for Studio & Activity Gallery */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
            role="group"
            aria-label="Filter kategori galeri"
          >
            {filterOptions.map((category) => (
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
        {!isLoaded ? (
          <div className="mt-8">
            <PublicCatalogSkeleton
              count={6}
              label="Memuat galeri dokumentasi kegiatan..."
            />
          </div>
        ) : visibleItems.length > 0 ? (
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
                      item.orientation === "portrait" &&
                      (!item.objectPosition || item.objectPosition === "center")
                        ? "object-contain p-2"
                        : `object-cover ${resolveObjectPositionClass(item.objectPosition)}`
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
                    {item.location && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.location}</span>
                      </>
                    )}
                    {item.dateLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {item.dateLabel}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900">
                    {item.title}
                  </h3>
                  {item.caption && (
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
                      {item.caption}
                    </p>
                  )}
                  {item.eventSlug && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <Link
                        to={`/event/${item.eventSlug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                      >
                        <span>Lihat Arsip Event</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center">
            <ImageOff className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              {sortedDocumentation.length === 0
                ? "Belum ada dokumentasi yang dipublikasikan"
                : `Belum ada dokumentasi pada kategori "${selectedCategory}"`}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              {sortedDocumentation.length === 0
                ? "Dokumentasi seminar, workshop, dan kelas akan muncul di sini setelah ditambahkan dari dashboard Admin."
                : "Pilih kategori lain atau tampilkan semua dokumentasi kegiatan."}
            </p>
            {selectedCategory !== "Semua" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("Semua")}
                className="mt-4 inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Tampilkan Semua Dokumentasi
              </button>
            )}
          </div>
        )}
      </Container>

      {renderLightbox()}
    </section>
  );
}
