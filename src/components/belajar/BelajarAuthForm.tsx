import { useState, type FormEvent } from "react";
import { BookOpen, Lock, Mail, Phone, User } from "lucide-react";
import { useBelajarAuth } from "../../context/BelajarAuthContext";
import {
  loginBelajarStudent,
  loginBelajarWithGoogle,
  registerBelajarStudent,
} from "../../lib/belajarApi";
import { signInWithGooglePopup } from "../../lib/firebaseAuth";

interface BelajarAuthFormProps {
  title?: string;
  subtitle?: string;
  defaultMode?: "login" | "register";
  compact?: boolean;
  onSuccess?: () => void;
}

export function BelajarAuthForm({
  title = "Masuk ke Dashboard Belajar",
  subtitle = "Akses kelas video Anda, upload bukti pembayaran manual, pantau riwayat transaksi, dan klaim sertifikat kelulusan.",
  defaultMode = "login",
  compact = false,
  onSuccess,
}: BelajarAuthFormProps) {
  const { setSession } = useBelajarAuth();
  const [mode, setMode] = useState<"login" | "register">(defaultMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSso() {
    setError(null);
    setGoogleLoading(true);
    try {
      const { accessToken } = await signInWithGooglePopup();
      const res = await loginBelajarWithGoogle(accessToken);
      setSession(res.token, res.student);
      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Login dengan Google dibatalkan atau gagal.";
      if (msg.includes("popup-closed") || msg.includes("cancelled-popup")) {
        setError("Jendela login Google ditutup sebelum selesai. Silakan coba lagi.");
      } else if (msg.includes("popup-blocked")) {
        setError("Popup login Google diblokir browser. Izinkan popup untuk melanjutkan.");
      } else {
        setError(msg);
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "register") {
        const res = await registerBelajarStudent({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        setSession(res.token, res.student);
      } else {
        const res = await loginBelajarStudent({
          email: email.trim(),
          password,
        });
        setSession(res.token, res.student);
      }
      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses autentikasi siswa."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || googleLoading;

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white ${
        compact ? "p-5" : "p-6 sm:p-8"
      }`}
    >
      {!compact && (
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-950 text-emerald-300">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
        </div>
      )}

      {/* Official-style Google SSO button */}
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleGoogleSso()}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-700/20 disabled:opacity-60"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          className="h-5 w-5 shrink-0"
          aria-hidden="true"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        <span>
          {googleLoading
            ? "Menghubungkan ke Google..."
            : mode === "register"
            ? "Daftar dengan Google"
            : "Masuk dengan Google"}
        </span>
      </button>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
        <span className="text-[11px] font-medium text-slate-500">atau gunakan email</span>
        <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
      </div>

      <div
        role="tablist"
        aria-label="Mode masuk siswa"
        className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          className={`whitespace-nowrap rounded-md py-2 text-xs font-semibold transition-colors ${
            mode === "login"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => {
            setMode("register");
            setError(null);
          }}
          className={`whitespace-nowrap rounded-md py-2 text-xs font-semibold transition-colors ${
            mode === "register"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Daftar Akun
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "register" && (
          <>
            <div>
              <label
                htmlFor="bjr-full-name"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="bjr-full-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap untuk sertifikat"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="bjr-phone"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Nomor WhatsApp
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="bjr-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="bjr-email"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="bjr-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="bjr-password"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="bjr-password"
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Minimal 8 karakter" : "Masukkan kata sandi"}
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
        >
          {submitting
            ? "Memproses..."
            : mode === "register"
            ? "Daftar & Mulai Belajar"
            : "Masuk ke Dashboard"}
        </button>
      </form>
    </div>
  );
}
