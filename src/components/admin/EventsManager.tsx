import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { EventAgendaItem, EventFormat, EventItem, EventStatus } from "../../types/event";
import {
  adminCreate,
  adminDelete,
  adminList,
  adminUpdate,
} from "../../lib/api";
import { ImageUploadField } from "./ImageUploadField";

interface EventsManagerProps {
  token: string;
  onDataChange: () => void;
}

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
  meetingUrl: string;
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
  status: "upcoming",
  speaker: "",
  collaborators: "",
  registrationUrl: "",
  meetingUrl: "",
  requirementsText: "",
  agenda: [{ time: "09:00", topic: "Pembukaan & Pengenalan", description: "" }],
  isPublished: true,
};

export function EventsManager({ token, onDataChange }: EventsManagerProps) {
  const [items, setItems] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<EventFormState>(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminList<EventItem>("events", token);
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat event.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setFormOpen(true);
  }

  function openEdit(evt: EventItem) {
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
      meetingUrl: evt.meetingUrl ?? "",
      requirementsText: evt.requirements.join("\n"),
      agenda: evt.agenda.length > 0 ? evt.agenda : [],
      isPublished: evt.isPublished,
    });
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        requirements: form.requirementsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        agenda: form.agenda.filter((a) => a.topic.trim().length > 0),
        seo: { title: `${form.title} | ARIDEV STUDIO`, description: form.description },
      };
      if (editingId) {
        await adminUpdate("events", editingId, payload, token);
      } else {
        await adminCreate("events", payload, token);
      }
      setFormOpen(false);
      await load();
      onDataChange();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Event &amp; Seminar
          </h2>
          <p className="text-sm text-slate-600">
            Tambah jadwal seminar, webinar, workshop baru, atau arsip kegiatan.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Event</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-brand-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? "Edit Event" : "Tambah Event Baru"}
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
            label="Poster / Banner Event"
            value={form.poster}
            onChange={(url) => setForm({ ...form, poster: url })}
            token={token}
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
              <label className="block text-xs font-semibold text-slate-700">Tanggal (YYYY-MM-DD / label)</label>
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
              <label className="block text-xs font-semibold text-slate-700">Mitra / Kolaborator</label>
              <input
                type="text"
                value={form.collaborators}
                onChange={(e) => setForm({ ...form, collaborators: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">URL Pendaftaran (Opsional)</label>
              <input
                type="url"
                value={form.registrationUrl}
                onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">URL Meeting Online (Opsional)</label>
              <input
                type="url"
                value={form.meetingUrl}
                onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Ringkasan Singkat</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Deskripsi Lengkap</label>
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
        <p className="text-sm text-slate-500">Memuat daftar event...</p>
      ) : (
        <div className="space-y-3">
          {items.map((evt) => (
            <div
              key={evt.id}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {(evt.posterWebSrc || evt.poster) && (
                    <img
                      src={evt.posterWebSrc || evt.poster}
                      alt={evt.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-brand-700">
                      {evt.category}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-slate-600">{evt.eventDate}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {evt.status}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">
                    {evt.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {evt.format} — {evt.location}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(evt)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                {confirmDeleteId === evt.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDelete(evt.id)}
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
          ))}
        </div>
      )}
    </div>
  );
}
