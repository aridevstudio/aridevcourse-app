import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Save } from "lucide-react";
import {
  fetchAdminSettings,
  updateAdminSettings,
  type SiteSettingsRecord,
} from "../../lib/api";
import { AdminFormSkeleton } from "../shared/Skeleton";

interface SettingsManagerProps {
  token: string;
  onDataChange: () => void;
}

const DEFAULT_FORM: SiteSettingsRecord = {
  brandName: "Tekunara",
  legalName: "Tekunara",
  foundedYear: 2021,
  websiteUrl: "https://www.tekunara.web.id",
  tagline: "Tekun berlatih, tumbuh berkarya.",
  regionFocus: "",
  whatsappNumber: "",
  whatsappDisplay: "",
  contactEmail: "",
  officialAddress: "",
  operatingHours: "",
  instagram: "",
  linkedin: "",
  youtube: "",
  github: "",
};

export function SettingsManager({ token, onDataChange }: SettingsManagerProps) {
  const [form, setForm] = useState<SiteSettingsRecord>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminSettings(token)
      .then((res) => {
        const loaded = { ...DEFAULT_FORM, ...res.settings };
        if (/^(PT\s+)?ARIDEV\s+STUDIO(\s+CREATIVE)?$/i.test(loaded.brandName.trim())) {
          loaded.brandName = "Tekunara";
        }
        if (/^(PT\s+)?ARIDEV\s+STUDIO(\s+CREATIVE)?$/i.test(loaded.legalName.trim())) {
          loaded.legalName = "Tekunara";
        }
        if (loaded.tagline.trim() === "Belajar Hari Ini, Bangun Masa Depan Digital.") {
          loaded.tagline = "Tekun berlatih, tumbuh berkarya.";
        }
        if (/^https?:\/\/(course\.)?aridevstudio\.com\/?$/i.test(loaded.websiteUrl.trim())) {
          loaded.websiteUrl = "https://www.tekunara.web.id";
        }
        setForm(loaded);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Gagal memuat pengaturan.")
      )
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updateAdminSettings(token, form);
      setSaved(true);
      onDataChange();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <AdminFormSkeleton fields={10} />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Pengaturan Perusahaan
          </h2>
          <p className="text-sm text-slate-600">
            Perubahan di sini otomatis memperbarui Footer, Kontak, FAQ, dan tombol WhatsApp.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Menyimpan..." : "Simpan Pengaturan"}</span>
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>Pengaturan perusahaan berhasil disimpan ke Firebase Firestore.</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Nama Brand</label>
          <input
            type="text"
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Nama Legal PT</label>
          <input
            type="text"
            value={form.legalName}
            onChange={(e) => setForm({ ...form, legalName: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Tahun Berdiri</label>
          <input
            type="number"
            value={form.foundedYear}
            onChange={(e) =>
              setForm({ ...form, foundedYear: Number(e.target.value) || 2021 })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Website Resmi</label>
          <input
            type="url"
            value={form.websiteUrl}
            onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">Tagline</label>
          <input
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Nomor WhatsApp (angka kode negara, cth: 6282321632097)
          </label>
          <input
            type="text"
            value={form.whatsappNumber}
            onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Tampilan Nomor WhatsApp
          </label>
          <input
            type="text"
            value={form.whatsappDisplay}
            onChange={(e) => setForm({ ...form, whatsappDisplay: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Email Resmi</label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Cakupan Layanan</label>
          <input
            type="text"
            value={form.regionFocus}
            onChange={(e) => setForm({ ...form, regionFocus: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Alamat Resmi</label>
          <input
            type="text"
            value={form.officialAddress}
            onChange={(e) => setForm({ ...form, officialAddress: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Jam Layanan</label>
          <input
            type="text"
            value={form.operatingHours}
            onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">URL Instagram</label>
          <input
            type="url"
            value={form.instagram}
            onChange={(e) => setForm({ ...form, instagram: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">URL LinkedIn</label>
          <input
            type="url"
            value={form.linkedin}
            onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">URL YouTube (Opsional)</label>
          <input
            type="url"
            value={form.youtube}
            onChange={(e) => setForm({ ...form, youtube: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-brand-700 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">URL GitHub (Opsional)</label>
          <input
            type="url"
            value={form.github}
            onChange={(e) => setForm({ ...form, github: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-brand-700 focus:outline-none"
          />
        </div>
      </div>
    </form>
  );
}
