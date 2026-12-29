import { useMemo, useState } from "react";
import { EventCard } from "../components/event/EventCard";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { PublicCatalogSkeleton } from "../components/shared/Skeleton";
import { useSiteData } from "../context/SiteDataContext";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";

type EventTab = "all" | "active" | "completed";

export function EventsPage() {
  const { events, isLoaded } = useSiteData();
  const [selectedTab, setSelectedTab] = useState<EventTab>("all");

  usePageSeo({
    title: "Daftar Event, Seminar & Workshop Teknologi",
    description:
      "Jadwal seminar teknologi, webinar edukasi digital, workshop coding, dan bootcamp dari ARIDEV STUDIO CREATIVE di Sukabumi dan online.",
    canonicalPath: "/event",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Event", path: "/event" },
    ]),
  });

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      if (selectedTab === "active") {
        return evt.status === "open" || evt.status === "upcoming" || evt.status === "closed";
      }
      if (selectedTab === "completed") {
        return evt.status === "completed";
      }
      return true;
    });
  }, [events, selectedTab]);

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-14">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Event" }]}
          />
          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-semibold text-brand-700">
              Agenda & Kegiatan Edukatif
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Seminar, Webinar, Workshop, dan Bootcamp
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Temukan jadwal kegiatan mendatang maupun arsip kegiatan yang
              telah terselenggara bersama ARIDEV STUDIO CREATIVE.
            </p>
          </div>
        </Container>
      </section>

      <section className="bg-slate-50 py-12 lg:py-16">
        <Container className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1"
              role="group"
              aria-label="Filter status kegiatan"
            >
              {(
                [
                  { value: "all", label: "Semua Kegiatan" },
                  { value: "active", label: "Akan Datang & Dibuka" },
                  { value: "completed", label: "Selesai" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setSelectedTab(tab.value)}
                  className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selectedTab === tab.value
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-500">
              Menampilkan{" "}
              <strong className="font-mono font-semibold tabular-nums text-slate-900">
                {filteredEvents.length}
              </strong>{" "}
              kegiatan
            </p>
          </div>

          {!isLoaded ? (
            <PublicCatalogSkeleton count={6} label="Memuat daftar event..." />
          ) : filteredEvents.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                Belum ada kegiatan pada kategori filter ini.
              </p>
              <button
                type="button"
                onClick={() => setSelectedTab("all")}
                className="mt-4 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
              >
                Lihat Semua Event
              </button>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
