import { ArrowRight, Calendar, CheckCircle2, Clock, Lock, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventItem } from "../../types/event";
import { getEventTicketPriceValue } from "../../lib/eventTicketApi";
import { formatRupiah, formatTanggalIndonesia, getEventStatusLabel } from "../../lib/utils";
import { ArtworkThumbnail } from "../shared/ArtworkThumbnail";

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const statusMeta = getEventStatusLabel(event.status);
  const ticketPrice = getEventTicketPriceValue(event);

  const StatusIcon =
    event.status === "open"
      ? CheckCircle2
      : event.status === "closed" || event.status === "completed"
      ? Lock
      : Calendar;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-brand-300">
      <Link to={`/event/${event.slug}`} className="block overflow-hidden">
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
        />
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-500">
            {event.category} · {event.format}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.toneClass}`}
          >
            <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{statusMeta.label}</span>
          </span>
        </div>

        <h3 className="mt-2.5 text-lg font-semibold leading-snug text-slate-900">
          <Link
            to={`/event/${event.slug}`}
            className="transition-colors hover:text-brand-700"
          >
            {event.title}
          </Link>
        </h3>

        <p className="mt-2.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {event.description}
        </p>

        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              {formatTanggalIndonesia(event.eventDate)}
            </span>
          </div>
          {event.startTime && event.endTime && (
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {event.startTime} – {event.endTime} WIB
              </span>
            </div>
          )}
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="line-clamp-2">{event.location}</span>
          </div>
          {(event.status === "open" || event.status === "upcoming") && (
            <div className="flex items-center gap-2 pt-0.5">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
              <span className="font-mono font-semibold text-brand-800 tabular-nums">
                {ticketPrice <= 0 ? "Tiket Gratis" : `Tiket ${formatRupiah(ticketPrice)}`}
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <Link
            to={`/event/${event.slug}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition-colors hover:border-brand-700 hover:bg-brand-700 hover:text-white"
          >
            <span>Lihat Detail Kegiatan</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
