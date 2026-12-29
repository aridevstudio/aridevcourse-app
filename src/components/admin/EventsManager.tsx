import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  QrCode,
  Search,
  Ticket,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type { EventAgendaItem, EventFormat, EventItem, EventStatus } from "../../types/event";
import {
  adminCreate,
  adminDelete,
  adminList,
  adminUpdate,
} from "../../lib/api";
import {
  checkInAdminEventTicket,
  fetchAdminEventMeetingAccess,
  fetchAdminEventTickets,
  getEventTicketPriceValue,
  getTicketStatusMeta,
  reviewAdminEventTicket,
  saveAdminEventMeetingAccess,
  type EventTicketItem,
} from "../../lib/eventTicketApi";
import { formatRupiah } from "../../lib/utils";
import { ProofPreviewModal } from "../belajar/ProofPreviewModal";
import { AdminListCardsSkeleton } from "../shared/Skeleton";
import { ImageUploadField } from "./ImageUploadField";

interface EventsManagerProps {
  token: string;
  onDataChange: () => void;
}

type EventsAdminTab = "events" | "tickets";

type EventFormState = {
  title: string;
  slug: string;
  category: string;
  description: string;
  longDescription: string;
  poster: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  format: EventFormat;
  status: EventStatus;
  speaker: string;
  collaborators: string;
  registrationUrl: string;
  ticketPrice: string;
  ticketQuota: string;
  meetingPlatform: string;
  meetingUrl: string;
  meetingPasscode: string;
  accessInstructions: string;
  googleMapsUrl: string;
  offlineCheckInNote: string;
  requirementsText: string;
  agenda: EventAgendaItem[];
  isPublished: boolean;
};

const EMPTY_EVENT: EventFormState = {
  title: "",
  slug: "",
  category: "Webinar",
  description: "",
  longDescription: "",
  poster: "",
  eventDate: new Date().toISOString().slice(0, 10),
  startTime: "09:00",
  endTime: "12:00",
  location: "Online via Zoom",
  format: "Online",
  status: "open",
  speaker: "",
  collaborators: "",
  registrationUrl: "",
  ticketPrice: "0",
  ticketQuota: "",
  meetingPlatform: "Zoom",
  meetingUrl: "",
  meetingPasscode: "",
  accessInstructions: "",
  googleMapsUrl: "",
  offlineCheckInNote: "",
  requirementsText: "",
  agenda: [{ time: "09:00", topic: "Pembukaan & Pengenalan", description: "" }],
  isPublished: true,
};

export function EventsManager({ token, onDataChange }: EventsManagerProps) {
  const [subTab, setSubTab] = useState<EventsAdminTab>("events");
  const [items, setItems] = useState<EventItem[]>([]);
  const [tickets, setTickets] = useState<EventTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<EventFormState>(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Ticket & Check-in Filters / Actions
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
  const [quickCode, setQuickCode] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [previewProofTicket, setPreviewProofTicket] = useState<EventTicketItem | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 4500);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [evtRes, ticketRes] = await Promise.all([
        adminList<EventItem>("events", token),
        fetchAdminEventTickets().catch(() => [] as EventTicketItem[]),
      ]);
      setItems(evtRes.items);
      setTickets(ticketRes);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat event.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  const reloadTickets = useCallback(async () => {
    setTicketsLoading(true);
    try {
      const ticketRes = await fetchAdminEventTickets();
      setTickets(ticketRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar tiket.");
    } finally {
      setTicketsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setFormOpen(true);
  }

  async function openEdit(evt: EventItem) {
    setEditingId(evt.id);
    setForm({
      title: evt.title,
      slug: evt.slug,
      category: evt.category,
      description: evt.description,
      longDescription: evt.longDescription,
      poster: evt.posterWebSrc || evt.poster,
      eventDate: evt.eventDate,
      startTime: evt.startTime ?? "",
      endTime: evt.endTime ?? "",
      location: evt.location,
      format: evt.format,
      status: evt.status,
      speaker: evt.speaker ?? "",
      collaborators: evt.collaborators ?? "",
      registrationUrl: evt.registrationUrl ?? "",
      ticketPrice: String(getEventTicketPriceValue(evt)),
      ticketQuota:
        typeof evt.ticketQuota === "number" && evt.ticketQuota > 0
          ? String(evt.ticketQuota)
          : "",
      meetingPlatform: evt.meetingPlatform || "Zoom",
      meetingUrl: evt.meetingUrl ?? "",
      meetingPasscode: "",
      accessInstructions: "",
      googleMapsUrl: "",
      offlineCheckInNote: evt.offlineCheckInNote ?? "",
      requirementsText: evt.requirements.join("\n"),
      agenda: evt.agenda.length > 0 ? evt.agenda : [],
      isPublished: evt.isPublished,
    });
    setFormOpen(true);

    try {
      const access = await fetchAdminEventMeetingAccess(evt.id);
      if (access) {
        setForm((prev) => ({
          ...prev,
          meetingPlatform: access.meetingPlatform || prev.meetingPlatform,
          meetingUrl: access.meetingUrl || prev.meetingUrl,
          meetingPasscode: access.meetingPasscode || "",
          accessInstructions: access.accessInstructions || "",
          googleMapsUrl: access.googleMapsUrl || "",
        }));
      }
    } catch {
      // Non-fatal if access doc not created yet
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const mapsUrlTrimmed = form.googleMapsUrl.trim();
      if (mapsUrlTrimmed && !/^https?:\/\//i.test(mapsUrlTrimmed)) {
        throw new Error("Link Google Maps harus diawali dengan https:// atau http://");
      }

      const parsedPrice = Math.max(0, Number(form.ticketPrice) || 0);
      const parsedQuota = form.ticketQuota.trim()
        ? Math.max(0, Math.round(Number(form.ticketQuota) || 0))
        : null;

      // Never publish private Zoom/Meet URL on public event document
      const payload = {
        title: form.title,
        slug: form.slug,
        category: form.category,
        description: form.description,
        longDescription: form.longDescription,
        poster: form.poster,
        eventDate: form.eventDate,
        startTime: form.startTime,
        endTime: form.endTime,
        location: form.location,
        format: form.format,
        status: form.status,
        speaker: form.speaker,
        collaborators: form.collaborators,
        registrationUrl: form.registrationUrl,
        meetingUrl: "",
        ticketPrice: parsedPrice,
        ticketQuota: parsedQuota,
        meetingPlatform: form.meetingPlatform,
        offlineCheckInNote: form.offlineCheckInNote,
        requirements: form.requirementsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        agenda: form.agenda.filter((a) => a.topic.trim().length > 0),
        isPublished: form.isPublished,
        seo: { title: `${form.title} | ARIDEV STUDIO`, description: form.description },
      };

      let savedId = editingId;
      if (editingId) {
        await adminUpdate("events", editingId, payload, token);
      } else {
        const created = await adminCreate<EventItem>("events", payload, token);
        savedId = created.item.id;
      }

      if (
        savedId &&
        (form.format === "Online" ||
          form.format === "Offline" ||
          form.format === "Hybrid" ||
          form.meetingUrl.trim() ||
          form.meetingPasscode.trim() ||
          form.accessInstructions.trim() ||
          mapsUrlTrimmed)
      ) {
        await saveAdminEventMeetingAccess(savedId, {
          meetingPlatform: form.meetingPlatform || "Zoom",
          meetingUrl: form.meetingUrl.trim(),
          meetingPasscode: form.meetingPasscode.trim(),
          accessInstructions: form.accessInstructions.trim(),
          googleMapsUrl: mapsUrlTrimmed,
        });
      }

      setFormOpen(false);
      await load();
      onDataChange();
      showNotice("Data event & pengaturan tiket berhasil disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminDelete("events", id, token);
      setConfirmDeleteId(null);
      await load();
      onDataChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus event.");
    }
  }

  async function handleReviewTicket(
    ticket: EventTicketItem,
    action: "approve" | "reject",
    reason = ""
  ) {
    setError(null);
    try {
      const updated = await reviewAdminEventTicket(ticket.id, action, reason);
      setRejectTargetId(null);
      setRejectReason("");
      await reloadTickets();
      onDataChange();
      showNotice(
        action === "approve"
          ? `Tiket ${updated.ticketCode} untuk ${updated.studentName} telah dikonfirmasi.`
          : `Pembayaran tiket ${updated.ticketCode} ditolak.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses tiket.");
    }
  }

  async function handleToggleCheckIn(ticket: EventTicketItem, checkedIn: boolean) {
    setError(null);
    try {
      const updated = await checkInAdminEventTicket(ticket.id, checkedIn);
      await reloadTickets();
      showNotice(
        checkedIn
          ? `${updated.studentName} (${updated.ticketCode}) ditandai hadir / registrasi ulang.`
          : `Status registrasi ulang ${updated.ticketCode} dibatalkan.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui check-in.");
    }
  }

  async function handleQuickCheckIn(e: FormEvent) {
    e.preventDefault();
    if (!quickCode.trim()) return;
    setCheckingIn(true);
    setError(null);
    try {
      const updated = await checkInAdminEventTicket(quickCode.trim(), true);
      setQuickCode("");
      await reloadTickets();
      showNotice(
        `Registrasi ulang BERHASIL: ${updated.studentName} (${updated.ticketCode}) — ${updated.eventTitle}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode tiket tidak valid.");
    } finally {
      setCheckingIn(false);
    }
  }

  const pendingTicketCount = tickets.filter((t) => t.status === "menunggu_verifikasi").length;

  const filteredTickets = tickets.filter((t) => {
    if (selectedEventFilter !== "all" && t.eventId !== selectedEventFilter) return false;
    if (selectedStatusFilter === "checkin_done") return Boolean(t.checkedInAt);
    if (selectedStatusFilter === "checkin_pending") {
      return t.status === "dikonfirmasi" && !t.checkedInAt;
    }
    if (selectedStatusFilter !== "all" && t.status !== selectedStatusFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Event, Tiket &amp; Registrasi Ulang
          </h2>
          <p className="text-sm text-slate-600">
            Kelola jadwal event, harga tiket, link Zoom/Meet privat, verifikasi pembayaran, dan check-in peserta offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubTab("events")}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                subTab === "events" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              Daftar Event ({items.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab("tickets");
                void reloadTickets();
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-colors ${
                subTab === "tickets" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Tiket &amp; Registrasi Ulang ({tickets.length})
                {pendingTicketCount > 0 ? ` · ${pendingTicketCount} baru` : ""}
              </span>
            </button>
          </div>

          {subTab === "events" && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Event</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* SUB-TAB 1: DAFTAR EVENT */}
      {subTab === "events" && (
        <>
          {formOpen && (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-brand-200 bg-white p-6 shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? "Edit Event & Pengaturan Tiket" : "Tambah Event Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ImageUploadField
                label="Poster / Thumbnail Event (1080 × 1080 px)"
                value={form.poster}
                onChange={(url) => setForm({ ...form, poster: url })}
                token={token}
                targetSize={{
                  width: 1080,
                  height: 1080,
                  fit: "cover",
                }}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Judul Event *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Kategori</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Webinar / Seminar / Workshop"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Format</label>
                    <select
                      value={form.format}
                      onChange={(e) =>
                        setForm({ ...form, format: e.target.value as EventFormat })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Online">Online</option>
                      <option value="Offline">Offline</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value as EventStatus })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="upcoming">Segera Hadir</option>
                      <option value="open">Pendaftaran Dibuka</option>
                      <option value="closed">Ditutup</option>
                      <option value="completed">Selesai / Arsip</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Tanggal (YYYY-MM-DD / label)
                  </label>
                  <input
                    type="text"
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Jam Mulai</label>
                    <input
                      type="text"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      placeholder="09:00"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Jam Selesai</label>
                    <input
                      type="text"
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                      placeholder="12:00"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Lokasi</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Pembicara</label>
                  <input
                    type="text"
                    value={form.speaker}
                    onChange={(e) => setForm({ ...form, speaker: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Mitra / Kolaborator
                  </label>
                  <input
                    type="text"
                    value={form.collaborators}
                    onChange={(e) => setForm({ ...form, collaborators: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {/* Ticketing & Access Security Section */}
                <div className="sm:col-span-2 space-y-4 rounded-xl border border-brand-200 bg-brand-50/40 p-4">
                  <h4 className="text-xs font-bold text-slate-900 uppercase">
                    Pengaturan Tiket &amp; Akses Peserta
                  </h4>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Harga Tiket (Rp · isi 0 untuk Gratis)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.ticketPrice}
                        onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Kuota Peserta (Opsional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.ticketQuota}
                        onChange={(e) => setForm({ ...form, ticketQuota: e.target.value })}
                        placeholder="Kosongkan jika tidak dibatasi"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>
                  </div>

                  {(form.format === "Online" || form.format === "Hybrid") && (
                    <div className="space-y-3 border-t border-brand-200/70 pt-3">
                      <p className="text-xs font-semibold text-emerald-900">
                        Akses Meeting Privat (hanya terbuka bagi pemegang tiket Terkonfirmasi)
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Platform
                          </label>
                          <select
                            value={form.meetingPlatform}
                            onChange={(e) =>
                              setForm({ ...form, meetingPlatform: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          >
                            <option value="Zoom">Zoom</option>
                            <option value="Google Meet">Google Meet</option>
                            <option value="Lainnya">Lainnya</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700">
                            Link Meeting Privat (Zoom / Google Meet)
                          </label>
                          <input
                            type="url"
                            value={form.meetingUrl}
                            onChange={(e) =>
                              setForm({ ...form, meetingUrl: e.target.value })
                            }
                            placeholder="https://zoom.us/j/... atau https://meet.google.com/..."
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Passcode / ID Meeting (Opsional)
                          </label>
                          <input
                            type="text"
                            value={form.meetingPasscode}
                            onChange={(e) =>
                              setForm({ ...form, meetingPasscode: e.target.value })
                            }
                            placeholder="Contoh: ARIDEV2026"
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Catatan Masuk Room (Opsional)
                          </label>
                          <input
                            type="text"
                            value={form.accessInstructions}
                            onChange={(e) =>
                              setForm({ ...form, accessInstructions: e.target.value })
                            }
                            placeholder="Link dibuka 15 menit sebelum acara dimulai"
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {(form.format === "Offline" || form.format === "Hybrid") && (
                    <div className="space-y-3 border-t border-brand-200/70 pt-3">
                      <p className="text-xs font-semibold text-emerald-900">
                        Akses Lokasi Offline &amp; Registrasi Ulang (hanya terbuka bagi pemegang tiket Terkonfirmasi)
                      </p>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Link Google Maps Lokasi Acara (Opsional)
                        </label>
                        <input
                          type="url"
                          value={form.googleMapsUrl}
                          onChange={(e) =>
                            setForm({ ...form, googleMapsUrl: e.target.value })
                          }
                          placeholder="https://maps.app.goo.gl/... atau https://www.google.com/maps/..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          Peserta event offline dengan tiket terkonfirmasi dapat langsung membuka peta arah lokasi ini dari halaman event dan Kartu Peserta Digital.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Instruksi Registrasi Ulang Offline (Ditampilkan di Kartu Peserta Digital)
                        </label>
                        <input
                          type="text"
                          value={form.offlineCheckInNote}
                          onChange={(e) =>
                            setForm({ ...form, offlineCheckInNote: e.target.value })
                          }
                          placeholder="Meja registrasi ulang dibuka pukul 08:30 WIB di lobi aula."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    URL Formulir Eksternal (Opsional)
                  </label>
                  <input
                    type="url"
                    value={form.registrationUrl}
                    onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Ringkasan Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Deskripsi Lengkap
                  </label>
                  <textarea
                    rows={3}
                    value={form.longDescription}
                    onChange={(e) => setForm({ ...form, longDescription: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Ketentuan Peserta (1 baris per poin)
                  </label>
                  <textarea
                    rows={2}
                    value={form.requirementsText}
                    onChange={(e) =>
                      setForm({ ...form, requirementsText: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <div className="sm:col-span-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Susunan Agenda</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          agenda: [...form.agenda, { time: "", topic: "", description: "" }],
                        })
                      }
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      + Tambah Sesi
                    </button>
                  </div>
                  {form.agenda.map((row, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        placeholder="09:00"
                        value={row.time}
                        onChange={(e) => {
                          const next = [...form.agenda];
                          next[idx] = { ...row, time: e.target.value };
                          setForm({ ...form, agenda: next });
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="Topik sesi"
                        value={row.topic}
                        onChange={(e) => {
                          const next = [...form.agenda];
                          next[idx] = { ...row, topic: e.target.value };
                          setForm({ ...form, agenda: next });
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
                      />
                      <input
                        type="text"
                        placeholder="Keterangan singkat"
                        value={row.description}
                        onChange={(e) => {
                          const next = [...form.agenda];
                          next[idx] = { ...row, description: e.target.value };
                          setForm({ ...form, agenda: next });
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            agenda: form.agenda.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 sm:col-span-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm({ ...form, isPublished: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-brand-700"
                  />
                  <span>Publikasikan di Website</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Event"}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <AdminListCardsSkeleton rows={4} withThumbnail />
          ) : (
            <div className="space-y-3">
              {items.map((evt) => {
                const price = getEventTicketPriceValue(evt);
                const eventTicketCount = tickets.filter((t) => t.eventId === evt.id).length;
                return (
                  <div
                    key={evt.id}
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {(evt.posterWebSrc || evt.poster) && (
                          <img
                            src={evt.posterWebSrc || evt.poster}
                            alt={evt.title}
                            className={`h-full w-full ${
                              evt.posterFit === "contain"
                                ? "object-contain p-0.5"
                                : "object-cover"
                            }`}
                          />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-semibold text-brand-700">{evt.category}</span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-600">{evt.eventDate}</span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono font-semibold text-slate-800 tabular-nums">
                            {price <= 0 ? "Gratis" : formatRupiah(price)}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {eventTicketCount} tiket
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {evt.status}
                          </span>
                        </div>
                        <h3 className="mt-1 text-sm font-bold text-slate-900">{evt.title}</h3>
                        <p className="text-xs text-slate-500">
                          {evt.format} — {evt.location}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void openEdit(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {confirmDeleteId === evt.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleDelete(evt.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(evt.id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          aria-label={`Hapus ${evt.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* SUB-TAB 2: TIKET & REGISTRASI ULANG */}
      {subTab === "tickets" && (
        <div className="space-y-5">
          {/* Quick Venue Check-in Bar */}
          <form
            onSubmit={handleQuickCheckIn}
            className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-white p-5 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="quick-checkin-code"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-900"
              >
                <QrCode className="h-4 w-4 text-brand-700" aria-hidden="true" />
                <span>Registrasi Ulang Cepat (Scan / Input Kode Tiket Offline)</span>
              </label>
              <div className="relative mt-2">
                <Search
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="quick-checkin-code"
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value)}
                  placeholder="Masukkan kode tiket peserta (contoh: EVT-8K3M9Q)"
                  className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 font-mono text-sm uppercase"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={checkingIn || !quickCode.trim()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{checkingIn ? "Memeriksa..." : "Konfirmasi Hadir"}</span>
            </button>
          </form>

          {/* Filter Row */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedEventFilter}
              onChange={(e) => setSelectedEventFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              <option value="all">Semua Event</option>
              {items.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>

            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              <option value="all">Semua Status ({tickets.length})</option>
              <option value="menunggu_verifikasi">
                Menunggu Verifikasi ({pendingTicketCount})
              </option>
              <option value="dikonfirmasi">Terkonfirmasi</option>
              <option value="checkin_pending">Belum Check-in (Terkonfirmasi)</option>
              <option value="checkin_done">Sudah Check-in / Hadir</option>
              <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>

          {ticketsLoading ? (
            <AdminListCardsSkeleton rows={4} />
          ) : filteredTickets.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Belum ada tiket peserta yang sesuai filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((t) => {
                const stMeta = getTicketStatusMeta(t.status);
                const supportsOffline =
                  t.eventFormat === "Offline" || t.eventFormat === "Hybrid";

                return (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            {t.ticketCode}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className={`font-bold ${stMeta.className}`}>
                            {stMeta.label}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono font-semibold text-slate-700 tabular-nums">
                            {t.amount <= 0 ? "Gratis" : formatRupiah(t.amount)}
                          </span>
                          {t.checkedInAt && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-semibold text-emerald-700">
                                Hadir ({new Date(t.checkedInAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB)
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-sm font-bold text-slate-900">
                          {t.studentName}{" "}
                          <span className="font-normal text-slate-500">
                            ({t.studentEmail}
                            {t.studentPhone ? ` · ${t.studentPhone}` : ""})
                          </span>
                        </p>

                        <p className="text-xs text-slate-600">
                          Event: <strong>{t.eventTitle}</strong> ({t.eventFormat})
                        </p>

                        {t.senderName && (
                          <p className="text-xs text-slate-500">
                            Pembayaran: {t.paymentMethod} · Pengirim {t.senderName}
                            {t.senderBank ? ` (${t.senderBank})` : ""} · Tgl {t.transferDate || "-"}
                          </p>
                        )}

                        {t.status === "ditolak" && t.rejectionReason && (
                          <p className="text-xs text-red-700">
                            Alasan ditolak: {t.rejectionReason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {t.hasProof && (
                          <button
                            type="button"
                            onClick={() => setPreviewProofTicket(t)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Lihat Bukti</span>
                          </button>
                        )}

                        {t.status === "menunggu_verifikasi" && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleReviewTicket(t, "approve")}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Konfirmasi Tiket</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTargetId(t.id);
                                setRejectReason("");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Tolak</span>
                            </button>
                          </>
                        )}

                        {t.status === "dikonfirmasi" && supportsOffline && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleCheckIn(t, !Boolean(t.checkedInAt))
                            }
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              t.checkedInAt
                                ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                : "bg-brand-950 text-white hover:bg-brand-900"
                            }`}
                          >
                            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {t.checkedInAt
                                ? "Batalkan Check-in"
                                : "Tandai Hadir (Check-in)"}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {rejectTargetId === t.id && (
                      <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Tulis alasan penolakan pembayaran tiket..."
                          className="flex-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleReviewTicket(t, "reject", rejectReason)}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Kirim Penolakan
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTargetId(null)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {previewProofTicket && (
        <ProofPreviewModal
          url={`event-ticket-proof://${encodeURIComponent(previewProofTicket.id)}`}
          token={token}
          title={`Bukti Pembayaran ${previewProofTicket.ticketCode}`}
          subtitle={`${previewProofTicket.studentName} · ${previewProofTicket.eventTitle}`}
          onClose={() => setPreviewProofTicket(null)}
        />
      )}
    </div>
  );
}
