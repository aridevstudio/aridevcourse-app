import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileUp,
  Info,
  Lock,
  MapPin,
  QrCode,
  Ticket,
  Video,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BelajarAuthForm } from "../components/belajar/BelajarAuthForm";
import { ProofPreviewModal } from "../components/belajar/ProofPreviewModal";
import { EventCard } from "../components/event/EventCard";
import { EventTicketCardModal } from "../components/event/EventTicketCardModal";
import { EventTicketProofModal } from "../components/event/EventTicketProofModal";
import { ArtworkThumbnail } from "../components/shared/ArtworkThumbnail";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import {
  EventTicketSidebarSkeleton,
  PublicDetailSkeleton,
} from "../components/shared/Skeleton";
import { SocialShareBar } from "../components/shared/SocialShareBar";
import { useBelajarAuth } from "../context/BelajarAuthContext";
import { useSiteData } from "../context/SiteDataContext";
import { isSafeHttpUrl } from "../lib/urlSafety";
import {
  createOrGetEventTicket,
  fetchMyEventTicket,
  fetchUnlockedEventMeetingAccess,
  getEventTicketPriceValue,
  getTicketStatusMeta,
  type EventMeetingAccess,
  type EventTicketItem,
} from "../lib/eventTicketApi";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { formatRupiah, formatTanggalIndonesia, getEventStatusLabel } from "../lib/utils";
import { NotFoundPage } from "./NotFoundPage";

export function EventDetailPage() {
  const { events, settings, isLoaded } = useSiteData();
  const { token, student } = useBelajarAuth();
  const { slug = "" } = useParams<{ slug: string }>();
  const event = events.find((e) => e.slug === slug);

  const [ticket, setTicket] = useState<EventTicketItem | null>(null);
  const [meetingAccess, setMeetingAccess] = useState<EventMeetingAccess | null>(null);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [ticketNotice, setTicketNotice] = useState<string | null>(null);
  const [participantPhone, setParticipantPhone] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [proofUploadOpen, setProofUploadOpen] = useState(false);
  const [proofPreviewOpen, setProofPreviewOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadTicketState = useCallback(async () => {
    if (!event || !token) {
      setTicket(null);
      setMeetingAccess(null);
      return;
    }
    setTicketLoading(true);
    try {
      const existing = await fetchMyEventTicket(event.id);
      setTicket(existing);
      if (existing?.status === "dikonfirmasi") {
        const access = await fetchUnlockedEventMeetingAccess(event.id);
        setMeetingAccess(access);
      } else {
        setMeetingAccess(null);
      }
    } catch {
      // Non-fatal
    } finally {
      setTicketLoading(false);
    }
  }, [event, token]);

  useEffect(() => {
    void loadTicketState();
  }, [loadTicketState]);

  useEffect(() => {
    if (student?.phone && !participantPhone) {
      setParticipantPhone(student.phone);
    }
  }, [student?.phone, participantPhone]);

  async function handleOrderTicket() {
    if (!event) return;
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    setOrdering(true);
    setTicketError(null);
    setTicketNotice(null);
    try {
      const res = await createOrGetEventTicket(event, {
        fullName: student?.fullName,
        phone: participantPhone.trim() || student?.phone,
      });
      setTicket(res.ticket);
      if (res.ticket.status === "dikonfirmasi") {
        const access = await fetchUnlockedEventMeetingAccess(event.id);
        setMeetingAccess(access);
        setTicketNotice(
          res.created
            ? "Tiket gratis berhasil diterbitkan!"
            : "Tiket Anda sudah aktif."
        );
      } else if (res.created) {
        setProofUploadOpen(true);
      }
    } catch (err) {
      setTicketError(err instanceof Error ? err.message : "Gagal memesan tiket.");
    } finally {
      setOrdering(false);
    }
  }

  async function handleCopyText(val: string, key: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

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
    imageUrl: event?.poster || undefined,
    noIndex: !event,
    structuredData,
  });

  if (!event) {
    if (!isLoaded) {
      return <PublicDetailSkeleton label="Memuat detail event..." />;
    }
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
              <div className="mx-auto max-w-md overflow-hidden rounded-xl border border-slate-800 lg:ml-auto lg:mr-0">
                <ArtworkThumbnail
                  src={event.poster}
                  webSrc={event.posterWebSrc}
                  alt={`Poster kegiatan ${event.title}`}
                  kicker={event.category}
                  title={event.title}
                  variant="event"
                  accent="navy"
                  aspectClass="aspect-square"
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

                {(() => {
                  const ticketPrice = getEventTicketPriceValue(event);
                  const supportsOnline = event.format === "Online" || event.format === "Hybrid";
                  const supportsOffline = event.format === "Offline" || event.format === "Hybrid";
                  const ticketStatusMeta = ticket ? getTicketStatusMeta(ticket.status) : null;
                  const resolvedMeetingUrl =
                    meetingAccess?.meetingUrl && isSafeHttpUrl(meetingAccess.meetingUrl)
                      ? meetingAccess.meetingUrl
                      : "";
                  const resolvedMapsUrl =
                    meetingAccess?.googleMapsUrl && isSafeHttpUrl(meetingAccess.googleMapsUrl)
                      ? meetingAccess.googleMapsUrl
                      : "";

                  return (
                    <div className="space-y-4">
                      {/* Price & Benefit Summary */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-slate-600">Biaya Tiket</span>
                          <span className="font-mono text-lg font-extrabold text-brand-800 tabular-nums">
                            {ticketPrice <= 0 ? "Gratis" : formatRupiah(ticketPrice)}
                          </span>
                        </div>
                        {typeof event.ticketQuota === "number" && event.ticketQuota > 0 && (
                          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                            Kuota tersedia: {event.ticketQuota} peserta
                          </p>
                        )}
                        <p className="mt-2.5 border-t border-slate-200 pt-2.5 text-xs leading-relaxed text-slate-600">
                          {event.format === "Online"
                            ? `Peserta terkonfirmasi mendapatkan link akses meeting ${event.meetingPlatform || "Zoom / Google Meet"}.`
                            : event.format === "Offline"
                            ? "Peserta terkonfirmasi mendapatkan Kartu Peserta Digital (QR Code) untuk registrasi ulang serta akses link Google Maps lokasi acara."
                            : `Peserta terkonfirmasi mendapatkan link meeting ${event.meetingPlatform || "Zoom / Google Meet"}, Kartu Peserta Digital, serta link Google Maps lokasi acara.`}
                        </p>
                      </div>

                      {ticketError && (
                        <div
                          role="alert"
                          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                        >
                          {ticketError}
                        </div>
                      )}

                      {ticketNotice && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                          {ticketNotice}
                        </div>
                      )}

                      {ticketLoading ? (
                        <EventTicketSidebarSkeleton />
                      ) : ticket ? (
                        <div className="space-y-3 rounded-xl border border-brand-200 bg-white p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[11px] font-medium text-slate-500">Kode Tiket Anda</p>
                              <p className="font-mono text-base font-extrabold text-slate-900">
                                {ticket.ticketCode}
                              </p>
                            </div>
                            <span className={`text-xs font-bold ${ticketStatusMeta?.className ?? ""}`}>
                              {ticketStatusMeta?.label}
                            </span>
                          </div>

                          {ticket.status === "dikonfirmasi" ? (
                            <div className="space-y-3 pt-1">
                              {supportsOnline && (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
                                  <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                                    <Video className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                                    <span>
                                      Akses Meeting ({meetingAccess?.meetingPlatform || event.meetingPlatform || "Zoom / Google Meet"})
                                    </span>
                                  </div>
                                  {resolvedMeetingUrl ? (
                                    <div className="mt-2 space-y-2">
                                      {meetingAccess?.meetingPasscode && (
                                        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5">
                                          <span className="text-[11px] text-slate-600">
                                            Passcode:{" "}
                                            <strong className="font-mono text-slate-900">
                                              {meetingAccess.meetingPasscode}
                                            </strong>
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              void handleCopyText(meetingAccess.meetingPasscode, "pass")
                                            }
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700"
                                          >
                                            {copiedKey === "pass" ? (
                                              <Check className="h-3 w-3" />
                                            ) : (
                                              <Copy className="h-3 w-3" />
                                            )}
                                            <span>{copiedKey === "pass" ? "Disalin" : "Salin"}</span>
                                          </button>
                                        </div>
                                      )}
                                      {meetingAccess?.accessInstructions && (
                                        <p className="text-[11px] leading-relaxed text-slate-700">
                                          {meetingAccess.accessInstructions}
                                        </p>
                                      )}
                                      <div className="flex flex-wrap gap-2">
                                        <a
                                          href={resolvedMeetingUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                                        >
                                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                          <span>Buka Link Meeting</span>
                                        </a>
                                        <button
                                          type="button"
                                          onClick={() => void handleCopyText(resolvedMeetingUrl, "url")}
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                          {copiedKey === "url" ? (
                                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                                          ) : (
                                            <Copy className="h-3.5 w-3.5" />
                                          )}
                                          <span>{copiedKey === "url" ? "Tersalin" : "Salin"}</span>
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-900">
                                      Link Zoom / Google Meet sedang disiapkan panitia dan akan muncul otomatis di sini.
                                    </p>
                                  )}
                                </div>
                              )}

                              {supportsOffline && (
                                <div className="space-y-3">
                                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-slate-900">
                                        Kartu Peserta Digital
                                      </span>
                                      <span
                                        className={`font-semibold ${
                                          ticket.checkedInAt ? "text-emerald-700" : "text-slate-600"
                                        }`}
                                      >
                                        {ticket.checkedInAt ? "Sudah Registrasi Ulang" : "Siap Check-in"}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                                      Tunjukkan QR Code pada kartu ini ke panitia saat registrasi ulang di lokasi acara.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => setCardModalOpen(true)}
                                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-950 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-900"
                                    >
                                      <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Buka &amp; Unduh Kartu Peserta</span>
                                    </button>
                                  </div>

                                  <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 text-xs">
                                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                      <MapPin className="h-4 w-4 text-brand-700" aria-hidden="true" />
                                      <span>Lokasi Acara (Google Maps)</span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-600">
                                      {event.location}
                                    </p>
                                    {resolvedMapsUrl ? (
                                      <div className="mt-2.5 flex flex-wrap gap-2">
                                        <a
                                          href={resolvedMapsUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                                        >
                                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                          <span>Buka di Google Maps</span>
                                        </a>
                                        <button
                                          type="button"
                                          onClick={() => void handleCopyText(resolvedMapsUrl, "maps")}
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                          {copiedKey === "maps" ? (
                                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                                          ) : (
                                            <Copy className="h-3.5 w-3.5" />
                                          )}
                                          <span>{copiedKey === "maps" ? "Tersalin" : "Salin"}</span>
                                        </button>
                                      </div>
                                    ) : (
                                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                                        Tautan Google Maps belum ditambahkan panitia. Gunakan alamat di atas sebagai patokan lokasi.
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : ticket.status === "menunggu_verifikasi" ? (
                            <div className="space-y-2.5">
                              <p className="text-xs leading-relaxed text-amber-800">
                                Bukti pembayaran telah diterima. Admin akan memverifikasi agar akses tiket Anda aktif.
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {ticket.hasProof && (
                                  <button
                                    type="button"
                                    onClick={() => setProofPreviewOpen(true)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Lihat Bukti</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {ticket.status === "ditolak" && ticket.rejectionReason && (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] text-red-800">
                                  <strong>Alasan ditolak:</strong> {ticket.rejectionReason}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => setProofUploadOpen(true)}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800"
                              >
                                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {ticket.status === "ditolak"
                                    ? "Upload Ulang Bukti Bayar"
                                    : "Upload Bukti Pembayaran"}
                                </span>
                              </button>
                            </div>
                          )}

                          <Link
                            to="/belajar/dashboard?tab=tiket"
                            className="block pt-1 text-center text-[11px] font-semibold text-brand-700 hover:underline"
                          >
                            Lihat semua tiket di Dashboard →
                          </Link>
                        </div>
                      ) : event.status === "open" ? (
                        <div className="space-y-3">
                          {token ? (
                            <>
                              <div>
                                <label
                                  htmlFor="event-wa-phone"
                                  className="mb-1 block text-xs font-semibold text-slate-700"
                                >
                                  Nomor WhatsApp (Opsional)
                                </label>
                                <input
                                  id="event-wa-phone"
                                  type="tel"
                                  value={participantPhone}
                                  onChange={(e) => setParticipantPhone(e.target.value)}
                                  placeholder="08xxxxxxxxxx"
                                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={ordering}
                                onClick={() => void handleOrderTicket()}
                                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
                              >
                                <Ticket className="h-4 w-4" aria-hidden="true" />
                                <span>
                                  {ordering
                                    ? "Memproses Tiket..."
                                    : ticketPrice <= 0
                                    ? "Klaim Tiket Gratis"
                                    : "Pesan Tiket Sekarang"}
                                </span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAuthModalOpen(true)}
                              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                            >
                              <Ticket className="h-4 w-4" aria-hidden="true" />
                              <span>
                                {ticketPrice <= 0
                                  ? "Masuk untuk Klaim Tiket"
                                  : "Masuk untuk Beli Tiket"}
                              </span>
                            </button>
                          )}

                          {event.registrationUrl && isSafeHttpUrl(event.registrationUrl) && (
                            <a
                              href={event.registrationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <span>Formulir Eksternal</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      ) : event.status === "upcoming" ? (
                        <Link
                          to={`/kontak?event=${encodeURIComponent(event.slug)}`}
                          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                        >
                          Tanya Jadwal Pembukaan Pendaftaran
                        </Link>
                      ) : (
                        <div className="rounded-lg bg-slate-100 p-3 text-center text-xs font-medium text-slate-600">
                          Pendaftaran untuk kegiatan ini tidak dibuka ({statusMeta.label}).
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="border-t border-slate-100 pt-4">
                  <SocialShareBar
                    label="Bagikan Event Ini"
                    title={event.title}
                    description={event.description}
                    path={`/event/${event.slug}`}
                    compact
                  />
                </div>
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

      {/* INLINE AUTH MODAL */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setAuthModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Masuk akun untuk pemesanan tiket"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl"
          >
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              aria-label="Tutup dialog login"
              className="absolute top-3 right-3 z-10 rounded-lg bg-white/90 p-1.5 text-slate-500 shadow-xs hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
            <BelajarAuthForm
              title="Masuk Akun untuk Pesan Tiket Event"
              subtitle="Gunakan akun Google Anda agar link meeting online atau Kartu Peserta Digital tersimpan di dashboard."
              onSuccess={() => setAuthModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* UPLOAD TICKET PROOF MODAL */}
      {proofUploadOpen && ticket && (
        <EventTicketProofModal
          ticket={ticket}
          onSuccess={(updated, message) => {
            setTicket(updated);
            setProofUploadOpen(false);
            setTicketNotice(message);
          }}
          onClose={() => setProofUploadOpen(false)}
        />
      )}

      {/* PROOF PREVIEW MODAL */}
      {proofPreviewOpen && ticket && token && (
        <ProofPreviewModal
          url={`event-ticket-proof://${encodeURIComponent(ticket.id)}`}
          token={token}
          title={`Bukti Pembayaran ${ticket.ticketCode}`}
          subtitle={`${event.title} · ${formatRupiah(ticket.amount)}`}
          onClose={() => setProofPreviewOpen(false)}
        />
      )}

      {/* DIGITAL PARTICIPANT CARD MODAL */}
      {cardModalOpen && ticket && (
        <EventTicketCardModal
          ticket={ticket}
          offlineCheckInNote={event.offlineCheckInNote}
          googleMapsUrl={meetingAccess?.googleMapsUrl}
          onClose={() => setCardModalOpen(false)}
        />
      )}
    </>
  );
}
