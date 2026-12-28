import { useState } from "react";
import { BookOpen, ShieldCheck } from "lucide-react";
import { useBelajarAuth } from "../../context/BelajarAuthContext";
import { syncGoogleStudentToFirestore } from "../../lib/belajarApi";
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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSso() {
    setError(null);
    setGoogleLoading(true);
    try {
      const profile = await signInWithGooglePopup();
      const res = await syncGoogleStudentToFirestore({
        uid: profile.uid,
        email: profile.email,
        displayName: profile.displayName,
        photoURL: profile.photoURL,
      });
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

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={googleLoading}
        onClick={() => void handleGoogleSso()}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-700/20 disabled:opacity-60"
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
            : defaultMode === "register"
            ? "Daftar / Masuk dengan Google"
            : "Masuk dengan Google"}
        </span>
      </button>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
        <p>
          Pendaftaran dan login menggunakan akun Google resmi yang terverifikasi.
          Progres kelas, riwayat pembayaran, dan sertifikat Anda tersimpan aman di
          Firebase Firestore.
        </p>
      </div>
    </div>
  );
}
