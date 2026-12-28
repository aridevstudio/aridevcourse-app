import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import {
  signInAdminWithGoogle,
  subscribeFirebaseAuth,
} from "../../lib/firebaseAuth";
import { ADMIN_EMAIL, isCurrentUserAdmin } from "../../lib/firebaseDb";

interface AdminAuthGateProps {
  onAuthenticated: (token: string, adminLabel: string) => void;
}

export function AdminAuthGate({ onAuthenticated }: AdminAuthGateProps) {
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeFirebaseAuth(async (user) => {
      if (!active) return;
      if (!user) {
        setChecking(false);
        return;
      }
      const allowed = await isCurrentUserAdmin();
      if (!active) return;
      if (allowed) {
        onAuthenticated(user.uid, user.displayName || user.email || "Admin");
      } else {
        setChecking(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [onAuthenticated]);

  async function handleGoogleLogin() {
    setError(null);
    setSubmitting(true);
    try {
      const admin = await signInAdminWithGoogle();
      onAuthenticated(admin.uid, admin.label);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Login admin dengan Google gagal.";
      if (msg.includes("popup-closed") || msg.includes("cancelled-popup")) {
        setError("Jendela login Google ditutup sebelum selesai. Silakan coba lagi.");
      } else if (msg.includes("popup-blocked")) {
        setError("Popup login Google diblokir browser. Izinkan popup untuk melanjutkan.");
      } else {
        setError(msg);
      }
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
            Firebase Firestore Admin
          </span>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-white p-7 text-slate-900 shadow-2xl sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-700 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Masuk Dashboard Admin
              </h1>
              <p className="text-xs text-slate-500">
                PT ARIDEV STUDIO CREATIVE
              </p>
            </div>
          </div>

          {checking ? (
            <div className="flex items-center justify-center py-10 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900">
                Database kini menggunakan <strong>Firebase Firestore</strong>.
                Masuk menggunakan akun Google admin yang diotorisasi (
                <span className="font-mono font-semibold">{ADMIN_EMAIL}</span>)
                untuk mengelola program, dokumentasi, LMS, pembayaran, dan user.
              </p>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleLogin()}
                className="flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60"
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
                  {submitting
                    ? "Memverifikasi Akun Admin..."
                    : "Masuk Admin dengan Google"}
                </span>
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400">
          Hak akses admin divalidasi langsung oleh Firestore Security Rules.
        </p>
      </div>
    </div>
  );
}
