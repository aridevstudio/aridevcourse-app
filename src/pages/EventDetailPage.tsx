import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  MapPin,
} from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { EventCard } from "../components/event/EventCard";
import { ArtworkThumbnail } from "../components/shared/ArtworkThumbnail";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { useSiteData } from "../context/SiteDataContext";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { formatTanggalIndonesia, getEventStatusLabel } from "../lib/utils";
import { NotFoundPage } from "./NotFoundPage";

export function EventDetailPage() {
  const { events, settings } = useSiteData();
  const { slug = "" } = useParams<{ slug: string }>();
  const event = events.find((e) => e.slug === slug);

  const structuredData = useMemo(() => {
    if (!event) return undefined;
    const attendanceMode =
      event.format === "Online"
        ? "https://schema.org/OnlineEventAttendanceMode"
        : event.format === "Hybrid"
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode";

    const hasIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(event.eventDate);
    const hasTime = Boolean(event.startTime && event.endTime);

    return [
      buildBreadcrumbSchema([
        { name: "Beranda", path: "/" },
        { name: "Event", path: "/event" },
        { name: event.title, path: `/event/${event.slug}` },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        description: event.seo.description,
        ...(hasIsoDate
          ? {
              startDate: hasTime
                ? `${event.eventDate}T${event.startTime}:00+07:00`
                : event.eventDate,
              endDate: hasTime
                ? `${event.eventDate}T${event.endTime}:00+07:00`
                : event.eventDate,
            }
          : {}),
        eventAttendanceMode: attendanceMode,
        location: {
          "@type": event.format === "Online" ? "VirtualLocation" : "Place",
          name: event.location,
        },
        organizer: {
          "@type": "EducationalOrganization",
          name: settings.brandName,
        },
      },
    ];
  }, [event, settings.brandName]);

  usePageSeo({
    title: event ? event.seo.title : "Event Tidak Ditemukan",
    description: event
      ? event.seo.description
      : "Kegiatan atau acara yang Anda cari tidak tersedia.",
    canonicalPath: event ? `/event/${event.slug}` : `/event/${slug}`,
    noIndex: !event,
    structuredData,
  });

  if (!event) {
    return (
      <NotFoundPage
        title="Event Tidak Ditemukan"
        description="Kegiatan yang Anda cari tidak tersedia, telah berakhir dan diarsipkan, atau belum dipublikasikan."
      />
    );
  }

  const statusMeta = getEventStatusLabel(event.status);
  const relatedEvents = events.filter((e) => e.id !== event.id).slice(0, 3);

  const StatusIcon =
    event.status === "open"
      ? CheckCircle2
      : event.status === "closed" || event.status === "completed"
      ? Lock
      : Calendar;

  return (
    <>
      {/* Event Hero */}
      <section className="border-b border-slate-800 bg-brand-950 py-12 text-white lg:py-16">
        <Container>
          <Breadcrumb
            dark
            items={[
              { label: "Beranda", to: "/" },
              { label: "Event", to: "/event" },
              { label: event.title },
            ]}
          />

          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <span className="text-brand-400">
                  {event.category} · {event.format}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-white">
                  <StatusIcon className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                  <span>{statusMeta.label}</span>
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {event.title}
              </h1>

              <p className="text-base leading-relaxed text-slate-300">
                {event.description}
              </p>

              <div className="flex flex-wrap gap-6 pt-2 text-sm text-slate-200">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand-400" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {formatTanggalIndonesia(event.eventDate)}
                  </span>
                </span>
                {event.startTime && event.endTime && (
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4 text-brand-400" aria-hidden="true" />
                    <span className="font-mono tabular-nums">
                      {event.startTime} – {event.endTime} WIB
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-800">
                <ArtworkThumbnail
                  src={event.poster}
                  webSrc={event.posterWebSrc}
                  alt={`Poster kegiatan ${event.title}`}
                  kicker={event.category}
                  title={event.title}
                  variant="event"
                  accent="navy"
                  aspectClass={
                    event.posterFit === "contain"
                      ? "aspect-[4/5]"
                      : "aspect-[4/3]"
                  }
                  fit={event.posterFit}
                  objectPosition={event.posterPosition}
                  priority
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Main Content */}
      <section className="border-b border-slate-200 bg-slate-50 py-12 lg:py-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              {event.isSampleEvent && (
                <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-4 text-sm text-slate-700">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-700"
                    aria-hidden="true"
                  />
                  <p>
                    <strong className="font-semibold text-slate-900">
                      Informasi Jadwal Contoh:
                    </strong>{" "}
                    Jadwal, lokasi rinci, pembicara, dan tautan pendaftaran
                    resmi akan diaktifkan setelah konfirmasi final oleh pengelola{" "}
                    {settings.brandName}.
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Tentang Kegiatan Ini
                </h2>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  {event.longDescription}
                </p>
              </div>

              {/* Agenda */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Susunan Agenda Acara
                </h2>
                <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                  {event.agenda.map((item) => (
                    <div
                      key={`${item.time}-${item.topic}`}
                      className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:gap-6"
                    >
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-brand-700">
                        {/^\d{2}:\d{2}/.test(item.time)
                          ? `${item.time} WIB`
                          : item.time}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.topic}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Requirements & Speaker */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Ketentuan Peserta
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    {event.requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400"
                          aria-hidden="true"
                        />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Pembicara & Kolaborator
                  </h2>
                  {event.speaker ? (
                    <div className="mt-3 space-y-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {event.speaker}
                      </p>
                      {event.collaborators && (
                        <p className="text-xs leading-relaxed text-slate-600">
                          {event.collaborators}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      Nama pembicara akan diumumkan setelah konfirmasi resmi dari
                      penyelenggara.
                    </p>
                  )}
                </div>
              </div>

              {/* Event Documentation Photos */}
              {event.galleryPhotos && event.galleryPhotos.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-xl font-bold text-slate-900">
                      Dokumentasi Kegiatan
                    </h2>
                    <Link
                      to="/galeri"
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Lihat di Portofolio Galeri →
                    </Link>
                  </div>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {event.galleryPhotos.map((photo) => (
                      <figure
                        key={photo.src}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <div
                          className={`w-full overflow-hidden bg-slate-100 ${
                            photo.orientation === "portrait"
                              ? "aspect-[3/4]"
                              : "aspect-[4/3]"
                          }`}
                        >
                          <picture>
                            {photo.webSrc && (
                              <source srcSet={photo.webSrc} type="image/jpeg" />
                            )}
                            <img
                              src={photo.src}
                              alt={photo.alt}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="h-full w-full object-cover object-[50%_28%]"
                            />
                          </picture>
                        </div>
                        <figcaption className="p-3.5 text-xs leading-relaxed text-slate-600">
                          {photo.caption}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 space-y-6 rounded-xl border border-slate-200 bg-white p-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-500">
                    Status Kegiatan
                  </p>
                  <p
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold ${statusMeta.toneClass}`}
                  >
                    <StatusIcon className="h-4 w-4" aria-hidden="true" />
                    <span>{statusMeta.label}</span>
                  </p>
                </div>

                <dl className="space-y-3 border-y border-slate-100 py-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Tanggal</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                      {formatTanggalIndonesia(event.eventDate)}
                    </dd>
                  </div>
                  {event.startTime && event.endTime && (
                    <div>
                      <dt className="text-xs text-slate-500">Waktu</dt>
                      <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                        {event.startTime} – {event.endTime} WIB
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs text-slate-500">Format & Lokasi</dt>
                    <dd className="mt-0.5 flex items-start gap-1.5 text-slate-900">
                      <MapPin
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>
                        {event.format} — {event.location}
                      </span>
                    </dd>
                  </div>
                  {event.registrationDeadline && (
                    <div>
                      <dt className="text-xs text-slate-500">
                        Batas Pendaftaran
                      </dt>
                      <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                        {formatTanggalIndonesia(event.registrationDeadline)}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Never display unconfigured registration or meeting links */}
                {event.status === "open" ? (
                  event.registrationUrl ? (
                    <a
                      href={event.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                    >
                      <span>Daftar Sekarang</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <div className="space-y-3">
                      <Link
                        to={`/kontak?event=${encodeURIComponent(event.slug)}`}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                      >
                        <span>Konfirmasi Minat Pendaftaran</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <p className="text-xs leading-relaxed text-slate-500">
                        Tautan formulir pendaftaran eksternal belum
                        dikonfigurasi. Gunakan halaman kontak untuk mencatat
                        minat keikutsertaan Anda.
                      </p>
                    </div>
                  )
                ) : event.status === "upcoming" ? (
                  <Link
                    to={`/kontak?event=${encodeURIComponent(event.slug)}`}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Tanya Jadwal Pembukaan Pendaftaran
                  </Link>
                ) : (
                  <div className="rounded-lg bg-slate-100 p-3 text-center text-xs font-medium text-slate-600">
                    Pendaftaran untuk kegiatan ini tidak dibuka (
                    {statusMeta.label}).
                  </div>
                )}
              </div>
            </aside>
          </div>
        </Container>
      </section>

      {relatedEvents.length > 0 && (
        <section className="bg-white py-14 lg:py-16">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Kegiatan Lainnya
              </h2>
              <Link
                to="/event"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                Lihat Semua Event →
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedEvents.map((item) => (
                <EventCard key={item.id} event={item} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
