import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, Lock, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
  fetchAdminAuthStatus,
  loginAdmin,
  setupAdminAccount,
} from "../../lib/api";

interface AdminAuthGateProps {
  onAuthenticated: (token: string, adminLabel: string) => void;
}

export function AdminAuthGate({ onAuthenticated }: AdminAuthGateProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envPasswordEnabled, setEnvPasswordEnabled] = useState(false);

  const [username, setUsername] = useState("admin");
  const [email, setEmail] = useState("aridevstudio@gmail.com");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminAuthStatus()
      .then((res) => {
        if (!active) return;
        setNeedsSetup(res.needsSetup);
        setEnvPasswordEnabled(res.envPasswordEnabled);
      })
      .catch(() => {
        if (!active) return;
        setError("Tidak dapat terhubung ke server backend SQLite.");
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSetupSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Kata sandi admin minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await setupAdminAccount({
        username: username.trim() || "admin",
        email: email.trim(),
        password,
      });
      onAuthenticated(res.token, res.admin.label);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat akun admin.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError("Masukkan kata sandi admin.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginAdmin({
        identifier: identifier.trim(),
        password,
      });
      onAuthenticated(res.token, res.admin.label);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login admin gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-950 px-4 py-12 text-white">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Situs</span>
          </Link>
          <span className="font-mono text-[11px] text-brand-400">
            SQLite Admin Panel
          </span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-white p-7 text-slate-900 shadow-2xl sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-white">
              {needsSetup ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                {loadingStatus
                  ? "Memuat Status Admin..."
                  : needsSetup
                  ? "Aktivasi Akun Admin Pertama"
                  : "Masuk Dashboard Admin"}
              </h1>
              <p className="text-xs text-slate-500">
                PT ARIDEV STUDIO CREATIVE
              </p>
            </div>
          </div>

          {loadingStatus ? (
            <div className="flex items-center justify-center py-10 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
          ) : needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                Database SQLite aktif dan belum memiliki akun admin. Buat akun
                admin pertama Anda sekarang. Setelah dibuat, halaman aktivasi
                ini akan terkunci otomatis.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Username Admin
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Admin
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi Baru (min. 8 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
              >
                {submitting ? "Menyimpan..." : "Buat Akun & Masuk Dashboard"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              {envPasswordEnabled && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  Mode sandi lingkungan aktif. Masukkan{" "}
                  <strong>ADMIN_PASSWORD</strong> untuk masuk ke dashboard.
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Username atau Email {envPasswordEnabled ? "(Opsional)" : ""}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin atau aridevstudio@gmail.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi Admin
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
              >
                {submitting ? "Memverifikasi..." : "Masuk ke Dashboard"}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">
          Sesi login hanya disimpan di memori halaman demi keamanan.
        </p>
      </div>
    </div>
  );
}
