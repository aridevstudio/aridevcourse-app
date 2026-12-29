import { useEffect, useState, type FormEvent } from "react";
import { Award, CheckCircle2, Star, Trash2, X } from "lucide-react";
import {
  deleteMyCourseReview,
  submitCourseReview,
  type BelajarCourseReview,
} from "../../lib/belajarApi";

const RATING_LABELS: Record<number, string> = {
  1: "Perlu Banyak Perbaikan",
  2: "Cukup",
  3: "Baik & Bermanfaat",
  4: "Sangat Bagus",
  5: "Luar Biasa & Direkomendasikan",
};

export function StarRatingDisplay({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "xs" | "sm" | "md";
}) {
  const iconCls =
    size === "xs"
      ? "h-3 w-3"
      : size === "md"
      ? "h-4 w-4"
      : "h-3.5 w-3.5";

  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`Rating ${rating} dari 5 bintang`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= Math.round(rating);
        return (
          <Star
            key={star}
            className={`${iconCls} ${
              active
                ? "fill-amber-400 text-amber-400"
                : "fill-slate-100 text-slate-300"
            }`}
            aria-hidden="true"
          />
        );
      })}
    </span>
  );
}

interface CourseReviewFormProps {
  token: string;
  courseId: string;
  courseTitle: string;
  existingReview?: {
    rating: number;
    comment: string;
  } | null;
  onSaved: (review: BelajarCourseReview, message: string) => void;
  onDeleted?: () => void;
  onCancel?: () => void;
}

export function CourseReviewForm({
  token,
  courseId,
  courseTitle,
  existingReview,
  onSaved,
  onDeleted,
  onCancel,
}: CourseReviewFormProps) {
  const [rating, setRating] = useState<number>(existingReview?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>(existingReview?.comment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRating(existingReview?.rating ?? 5);
    setComment(existingReview?.comment ?? "");
    setError(null);
  }, [existingReview?.rating, existingReview?.comment, courseId]);

  const displayedRating = hoverRating ?? rating;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (comment.trim().length < 10) {
      setError("Tuliskan ulasan minimal 10 karakter agar membantu calon peserta lain.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitCourseReview(token, courseId, { rating, comment });
      onSaved(res.item, res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan ulasan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!existingReview) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteMyCourseReview(token, courseId);
      onDeleted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus ulasan.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="text-xs font-semibold text-slate-700">
          Penilaian Anda untuk <span className="text-slate-900">{courseTitle}</span>
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-1"
            onMouseLeave={() => setHoverRating(null)}
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= displayedRating;
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onClick={() => setRating(star)}
                  aria-label={`Beri ${star} bintang`}
                  className="rounded-lg p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-700"
                >
                  <Star
                    className={`h-7 w-7 transition-colors ${
                      active
                        ? "fill-amber-400 text-amber-400"
                        : "fill-slate-100 text-slate-300"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
            {displayedRating}/5 · {RATING_LABELS[displayedRating]}
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor={`review-comment-${courseId}`}
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          Ceritakan pengalaman belajar Anda
        </label>
        <textarea
          id={`review-comment-${courseId}`}
          rows={4}
          minLength={10}
          maxLength={2000}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Bagaimana penjelasan mentor, kelengkapan materi video, dan manfaat proyek yang dipelajari?"
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
        />
        <p className="mt-1 text-right font-mono text-[11px] text-slate-400 tabular-nums">
          {comment.trim().length}/2000 karakter (min. 10)
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div>
          {existingReview && onDeleted && (
            <button
              type="button"
              disabled={deleting || submitting}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{deleting ? "Menghapus..." : "Hapus Ulasan"}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Nanti Saja
            </button>
          )}
          <button
            type="submit"
            disabled={submitting || deleting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {submitting
                ? "Menyimpan..."
                : existingReview
                ? "Simpan Perubahan Ulasan"
                : "Kirim Ulasan"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

interface CourseReviewModalProps {
  token: string;
  courseId: string;
  courseTitle: string;
  existingReview?: {
    rating: number;
    comment: string;
  } | null;
  isJustCompleted?: boolean;
  onSaved: (review: BelajarCourseReview, message: string) => void;
  onDeleted?: () => void;
  onClose: () => void;
}

export function CourseReviewModal({
  token,
  courseId,
  courseTitle,
  existingReview,
  isJustCompleted,
  onSaved,
  onDeleted,
  onClose,
}: CourseReviewModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ulasan kelas"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-brand-700">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {existingReview
                  ? "Ubah Ulasan Kelas"
                  : isJustCompleted
                  ? "Selamat! Kelas Selesai — Beri Ulasan"
                  : "Beri Ulasan Kelas"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Ulasan lulusan terverifikasi akan dikurasi admin sebelum dipublikasikan di halaman kelas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form ulasan"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          <CourseReviewForm
            token={token}
            courseId={courseId}
            courseTitle={courseTitle}
            existingReview={existingReview}
            onSaved={onSaved}
            onDeleted={onDeleted}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
