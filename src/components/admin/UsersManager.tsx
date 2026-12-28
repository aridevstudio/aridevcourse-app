import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Eye,
  KeyRound,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
import { ProofPreviewModal } from "../belajar/ProofPreviewModal";
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminBelajarCourses,
  fetchAdminUserDetail,
  fetchAdminUsers,
  grantAdminUserCourseAccess,
  isSafeDisplayUrl,
  updateAdminUser,
  type AdminBelajarCourse,
  type AdminUserDetailResponse,
  type AdminUserSummary,
  type BelajarPaymentItem,
} from "../../lib/belajarApi";
import { formatRupiah } from "../../lib/utils";

type UserFilter = "all" | "active" | "suspended" | "google" | "password";

function formatDateId(iso: string): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function getAuthLabel(provider: string): string {
  if (provider === "google") return "Google SSO";
  if (provider === "both") return "Google + Email";
  return "Email";
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

export function UsersManager({
  token,
  onDataChange,
}: {
  token: string;
  onDataChange?: () => void;
}) {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [courses, setCourses] = useState<AdminBelajarCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit / reset password modal
  const [editTarget, setEditTarget] = useState<AdminUserSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Detail modal
  const [detailData, setDetailData] = useState<AdminUserDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [grantCourseId, setGrantCourseId] = useState("");
  const [granting, setGranting] = useState(false);
  const [previewPayment, setPreviewPayment] = useState<BelajarPaymentItem | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<AdminUserSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, cRes] = await Promise.all([
        fetchAdminUsers(token),
        fetchAdminBelajarCourses(token),
      ]);
      setUsers(uRes.items);
      setCourses(cRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data pengguna.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "active" && !u.isActive) return false;
      if (filter === "suspended" && u.isActive) return false;
      if (filter === "google" && u.authProvider !== "google" && u.authProvider !== "both")
        return false;
      if (filter === "password" && u.authProvider !== "password" && u.authProvider !== "both")
        return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, query, filter]);

  const stats = useMemo(() => {
    const active = users.filter((u) => u.isActive).length;
    const google = users.filter(
      (u) => u.authProvider === "google" || u.authProvider === "both"
    ).length;
    const suspended = users.length - active;
    return { total: users.length, active, google, suspended };
  }, [users]);

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await createAdminUser(token, {
        fullName: createName.trim(),
        email: createEmail.trim(),
        phone: createPhone.trim(),
        password: createPassword,
        isActive: true,
      });
      notify("Pengguna baru berhasil ditambahkan.");
      setShowCreate(false);
      setCreateName("");
      setCreateEmail("");
      setCreatePhone("");
      setCreatePassword("");
      await loadAll();
      onDataChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan pengguna.");
    } finally {
      setCreating(false);
    }
  }

  function openEdit(u: AdminUserSummary) {
    setEditTarget(u);
    setEditName(u.fullName);
    setEditPhone(u.phone);
    setEditActive(u.isActive);
    setEditNewPassword("");
    setError(null);
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setError(null);
    try {
      await updateAdminUser(token, editTarget.id, {
        fullName: editName.trim(),
        phone: editPhone.trim(),
        isActive: editActive,
        newPassword: editNewPassword || undefined,
      });
      notify(
        editNewPassword
          ? `Profil & kata sandi ${editName.trim()} diperbarui (sesi lama direset).`
          : `Data pengguna ${editName.trim()} berhasil diperbarui.`
      );
      setEditTarget(null);
      await loadAll();
      onDataChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui pengguna.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleToggleActive(u: AdminUserSummary) {
    setTogglingId(u.id);
    setError(null);
    try {
      await updateAdminUser(token, u.id, { isActive: !u.isActive });
      notify(
        !u.isActive
          ? `Akun ${u.fullName} berhasil diaktifkan kembali.`
          : `Akun ${u.fullName} dinonaktifkan & sesinya dihentikan.`
      );
      await loadAll();
      onDataChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status pengguna.");
    } finally {
      setTogglingId(null);
    }
  }

  async function openDetail(userId: string) {
    setDetailLoading(true);
    setDetailData(null);
    setGrantCourseId(courses[0]?.id ?? "");
    setError(null);
    try {
      const res = await fetchAdminUserDetail(token, userId);
      setDetailData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail pengguna.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleGrantCourse() {
    if (!detailData || !grantCourseId) return;
    setGranting(true);
    setError(null);
    try {
      const res = await grantAdminUserCourseAccess(token, detailData.user.id, grantCourseId);
      notify(`Akses kelas "${res.courseTitle}" diaktifkan untuk ${detailData.user.fullName}.`);
      await openDetail(detailData.user.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memberikan akses kelas.");
    } finally {
      setGranting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdminUser(token, deleteTarget.id);
      notify(`Pengguna ${deleteTarget.fullName} berhasil dihapus.`);
      setDeleteTarget(null);
      if (detailData?.user.id === deleteTarget.id) setDetailData(null);
      await loadAll();
      onDataChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pengguna.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Manajemen User
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola akun siswa yang terdaftar via Google SSO maupun email, pantau akses kelas, riwayat pembayaran, status aktif, dan reset kata sandi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCreate(true);
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah User</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Pengguna", value: stats.total, sub: "Terdaftar di LMS" },
          { label: "Akun Aktif", value: stats.active, sub: "Dapat masuk & belajar" },
          { label: "Google SSO", value: stats.google, sub: "Terhubung akun Google" },
          { label: "Nonaktif", value: stats.suspended, sub: "Akses login ditangguhkan" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <p className="text-xs font-semibold text-slate-500">{item.label}</p>
            <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, email, WhatsApp..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all" as UserFilter, label: `Semua (${users.length})` },
            { id: "active" as UserFilter, label: "Aktif" },
            { id: "suspended" as UserFilter, label: "Nonaktif" },
            { id: "google" as UserFilter, label: "Google SSO" },
            { id: "password" as UserFilter, label: "Email" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? "bg-brand-950 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Users Table */}
      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Login</th>
                <th className="px-4 py-3">Kelas &amp; Sertifikat</th>
                <th className="px-4 py-3">Pembayaran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {users.length === 0
                      ? "Belum ada pengguna terdaftar. Pengguna yang mendaftar melalui Google SSO atau Email akan muncul di sini."
                      : "Tidak ada pengguna yang sesuai dengan pencarian atau filter."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="align-middle hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {u.avatarUrl && isSafeDisplayUrl(u.avatarUrl) ? (
                          <img
                            src={u.avatarUrl}
                            alt={u.fullName}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-950 text-[11px] font-bold text-emerald-300">
                            {getInitials(u.fullName)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">{u.fullName}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {u.email}
                            {u.phone ? ` · ${u.phone}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{getAuthLabel(u.authProvider)}</p>
                      <p className="text-[11px] text-slate-500">
                        Daftar {formatDateId(u.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      <p className="font-medium text-slate-900">
                        {u.activeClassCount} aktif · {u.enrolledCount} total
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {u.certificateCount} sertifikat
                      </p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      <p className="font-mono font-semibold text-slate-900">
                        {formatRupiah(u.totalPaidAmount)}
                      </p>
                      {u.pendingPaymentCount > 0 && (
                        <p className="text-[11px] font-semibold text-amber-700">
                          {u.pendingPaymentCount} perlu dicek
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-semibold ${
                          u.isActive ? "text-brand-700" : "text-red-700"
                        }`}
                      >
                        {u.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                      {u.isActive && u.activeSessions > 0 && (
                        <p className="text-[11px] text-slate-500">
                          {u.activeSessions} sesi aktif
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(u.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === u.id}
                          onClick={() => void handleToggleActive(u)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${
                            u.isActive
                              ? "border-amber-200 text-amber-800 hover:bg-amber-50"
                              : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                          }`}
                          aria-label={u.isActive ? `Nonaktifkan ${u.fullName}` : `Aktifkan ${u.fullName}`}
                        >
                          {u.isActive ? (
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{u.isActive ? "Nonaktifkan" : "Aktifkan"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          aria-label={`Hapus ${u.fullName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setShowCreate(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tambah pengguna baru"
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tambah User Baru</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Buat akun siswa baru secara manual di SQLite.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp (Opsional)
                </label>
                <input
                  type="tel"
                  value={createPhone}
                  onChange={(e) => setCreatePhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kata Sandi Awal (min. 8 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
              >
                {creating ? "Menyimpan..." : "Simpan User"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT / RESET PASSWORD MODAL */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setEditTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit pengguna"
        >
          <form
            onSubmit={handleEditSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Edit User &amp; Reset Sandi</h2>
                <p className="mt-0.5 text-xs text-slate-500">{editTarget.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Reset Kata Sandi Baru (Kosongkan jika tidak diubah)
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={editNewPassword}
                  onChange={(e) => setEditNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                />
                <span>Akun Aktif (nonaktifkan untuk memblokir login &amp; mencabut sesi)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
              >
                {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DETAIL USER MODAL */}
      {(detailLoading || detailData) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => {
            setDetailData(null);
            setDetailLoading(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Detail pengguna"
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading || !detailData ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Memuat detail pengguna...
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3.5">
                    {detailData.user.avatarUrl && isSafeDisplayUrl(detailData.user.avatarUrl) ? (
                      <img
                        src={detailData.user.avatarUrl}
                        alt={detailData.user.fullName}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-950 text-sm font-bold text-emerald-300">
                        {getInitials(detailData.user.fullName)}
                      </div>
                    )}
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        {detailData.user.fullName}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {detailData.user.email}
                        {detailData.user.phone ? ` · ${detailData.user.phone}` : ""} ·{" "}
                        {getAuthLabel(detailData.user.authProvider)} ·{" "}
                        <span
                          className={
                            detailData.user.isActive
                              ? "font-semibold text-brand-700"
                              : "font-semibold text-red-700"
                          }
                        >
                          {detailData.user.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailData(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    aria-label="Tutup detail"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Direct Grant Course Access */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-bold text-slate-800">
                    Berikan Akses Kelas Langsung (Manual / Beasiswa)
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <select
                      value={grantCourseId}
                      onChange={(e) => setGrantCourseId(e.target.value)}
                      className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.price <= 0 ? "Gratis" : formatRupiah(c.price)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={granting || !grantCourseId}
                      onClick={() => void handleGrantCourse()}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{granting ? "Mengaktifkan..." : "Aktifkan Akses"}</span>
                    </button>
                  </div>
                </div>

                {/* Enrollments */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Kelas yang Diikuti ({detailData.enrollments.length})
                  </h3>
                  {detailData.enrollments.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Pengguna ini belum terdaftar di kelas video mana pun.
                    </p>
                  ) : (
                    <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {detailData.enrollments.map((enr) => (
                        <div
                          key={enr.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">{enr.courseTitle}</p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {enr.completedLessons}/{enr.totalLessons} materi ({enr.progressPercent}%)
                              {enr.certificateCode ? ` · Sertifikat: ${enr.certificateCode}` : ""}
                            </p>
                          </div>
                          <span
                            className={`font-semibold ${
                              enr.accessStatus === "aktif"
                                ? "text-brand-700"
                                : enr.accessStatus === "menunggu_konfirmasi"
                                ? "text-amber-700"
                                : "text-red-700"
                            }`}
                          >
                            {enr.accessStatus === "aktif"
                              ? "Aktif"
                              : enr.accessStatus === "menunggu_konfirmasi"
                              ? "Menunggu"
                              : "Dibatalkan"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Payments */}
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Riwayat Pembayaran ({detailData.payments.length})
                  </h3>
                  {detailData.payments.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Belum ada transaksi pembayaran manual.
                    </p>
                  ) : (
                    <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {detailData.payments.map((pay) => (
                        <div
                          key={pay.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                        >
                          <div>
                            <p className="font-mono font-bold text-slate-900">
                              {pay.invoiceCode}{" "}
                              <span className="font-sans font-normal text-slate-600">
                                · {pay.courseTitle}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {formatRupiah(pay.amount)} · {pay.paymentMethod} ·{" "}
                              {formatDateId(pay.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {pay.hasProof && (
                              <button
                                type="button"
                                onClick={() => setPreviewPayment(pay)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Bukti</span>
                              </button>
                            )}
                            <span
                              className={`font-semibold ${
                                pay.status === "disetujui"
                                  ? "text-brand-700"
                                  : pay.status === "menunggu_verifikasi"
                                  ? "text-amber-700"
                                  : pay.status === "ditolak"
                                  ? "text-red-700"
                                  : "text-slate-600"
                              }`}
                            >
                              {pay.status === "disetujui"
                                ? "Disetujui"
                                : pay.status === "menunggu_verifikasi"
                                ? "Perlu Cek"
                                : pay.status === "ditolak"
                                ? "Ditolak"
                                : "Belum Upload"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus pengguna"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <h2 className="text-base font-bold text-slate-900">Hapus Akun Pengguna?</h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Anda akan menghapus akun <strong>{deleteTarget.fullName}</strong> ({deleteTarget.email}) beserta seluruh riwayat pendaftaran kelas, progres belajar, tagihan, dan berkas bukti pembayarannya. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus Permanen"}
              </button>
            </div>
          </div>
        </div>
      )}

      {previewPayment && (
        <ProofPreviewModal
          url={`/api/admin/belajar/payments/${encodeURIComponent(previewPayment.id)}/proof`}
          token={token}
          title={`Bukti ${previewPayment.invoiceCode}`}
          subtitle={`${previewPayment.courseTitle} · ${formatRupiah(previewPayment.amount)}`}
          onClose={() => setPreviewPayment(null)}
        />
      )}
    </div>
  );
}
