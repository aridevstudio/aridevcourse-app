import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { EventCard } from "../event/EventCard";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";

export function EventsSection() {
  const { events } = useSiteData();
  const highlightedEvents = events.slice(0, 3);

  return (
    <section className="border-b border-slate-200 bg-white py-12 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading
          kicker="Agenda & Arsip Kegiatan"
          title="Seminar, Webinar, dan Workshop"
          description="Jadwal kegiatan mendatang maupun arsip kolaborasi yang telah terselenggara."
          action={
            <Link
              to="/event"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
            >
              <span>Lihat Semua Event</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {highlightedEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </Container>
    </section>
  );
}
