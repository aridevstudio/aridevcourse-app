import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileUp,
  LogOut,
  MapPin,
  Play,
  QrCode,
  Receipt,
  Save,
  Star,
  Ticket,
  User,
  Video,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { BelajarAuthForm } from "../components/belajar/BelajarAuthForm";
import { CertificatePreviewModal } from "../components/belajar/CertificatePreviewModal";
import {
  CourseReviewModal,
  StarRatingDisplay,
} from "../components/belajar/CourseReviewModal";
import { ProofPreviewModal } from "../components/belajar/ProofPreviewModal";
import { EventTicketCardModal } from "../components/event/EventTicketCardModal";
import { EventTicketProofModal } from "../components/event/EventTicketProofModal";
import { BelajarDashboardSkeleton } from "../components/shared/Skeleton";
import { useBelajarAuth } from "../context/BelajarAuthContext";
import {
  fetchBelajarPaymentInfo,
  fetchMyBelajarEnrollments,
  fetchMyBelajarPayments,
  isSafeDisplayUrl,
  updateMyBelajarProfile,
  uploadPaymentProof,
  type BelajarMyEnrollmentItem,
  type BelajarPaymentInfo,
  type BelajarPaymentItem,
} from "../lib/belajarApi";
import {
  fetchMyEventTickets,
  fetchUnlockedEventMeetingAccess,
  getTicketStatusMeta,
  type EventMeetingAccess,
  type EventTicketItem,
} from "../lib/eventTicketApi";
import { usePageSeo } from "../lib/seo";
import { isSafeHttpUrl } from "../lib/urlSafety";
import { formatRupiah } from "../lib/utils";

type DashboardTab = "kelas" | "tiket" | "pembayaran" | "sertifikat" | "profil";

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

function getPaymentStatusMeta(status: string) {
  switch (status) {
    case "disetujui":
      return { label: "Disetujui", className: "text-brand-700" };
    case "menunggu_verifikasi":
      return { label: "Menunggu Verifikasi", className: "text-amber-700" };
    case "ditolak":
      return { label: "Ditolak", className: "text-red-700" };
    default:
      return { label: "Menunggu Pembayaran", className: "text-slate-700" };
  }
}

export function BelajarDashboardPage() {
  usePageSeo({
    title: "Dashboard Siswa | Akses Kelas & Pembayaran",
    description:
      "Kelola akses kelas video, upload bukti pembayaran manual, lihat riwayat transaksi, dan unduh sertifikat di ARIDEV LMS.",
    canonicalPath: "/belajar/dashboard",
    noIndex: true,
  });

  const { token, student, updateStudent, logout } = useBelajarAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") as DashboardTab | null;
  const activeTab: DashboardTab =
    tabParam && ["kelas", "tiket", "pembayaran", "sertifikat", "profil"].includes(tabParam)
      ? tabParam
      : "kelas";

  const [enrollments, setEnrollments] = useState<BelajarMyEnrollmentItem[]>([]);
  const [payments, setPayments] = useState<BelajarPaymentItem[]>([]);
  const [eventTickets, setEventTickets] = useState<EventTicketItem[]>([]);
  const [ticketMeetingMap, setTicketMeetingMap] = useState<Record<string, EventMeetingAccess | null>>({});
  const [ticketProofTarget, setTicketProofTarget] = useState<EventTicketItem | null>(null);
  const [ticketCardTarget, setTicketCardTarget] = useState<EventTicketItem | null>(null);
  const [previewTicketProof, setPreviewTicketProof] = useState<EventTicketItem | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<BelajarPaymentInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedCert, setSelectedCert] = useState<BelajarMyEnrollmentItem | null>(null);
  const [reviewTarget, setReviewTarget] = useState<BelajarMyEnrollmentItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Proof upload modal
  const [uploadTarget, setUploadTarget] = useState<BelajarPaymentItem | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("Transfer Bank");
  const [senderName, setSenderName] = useState("");
  const [senderBank, setSenderBank] = useState("");
  const [transferDate, setTransferDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileDataUrl, setFileDataUrl] = useState("");
  const [fileMime, setFileMime] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Proof preview modal
  const [previewPayment, setPreviewPayment] = useState<BelajarPaymentItem | null>(null);

  // Profile form
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 4000);
  }, []);

  const setActiveTab = (next: DashboardTab) => {
    setSearchParams(next === "kelas" ? {} : { tab: next });
  };

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [enrRes, payRes, infoRes, ticketsRes] = await Promise.all([
        fetchMyBelajarEnrollments(token),
        fetchMyBelajarPayments(token),
        fetchBelajarPaymentInfo(),
        fetchMyEventTickets().catch(() => [] as EventTicketItem[]),
      ]);
      setEnrollments(enrRes.items);
      setPayments(payRes.items);
      setPaymentInfo(infoRes.item);
      setEventTickets(ticketsRes);

      const confirmedTickets = ticketsRes.filter((t) => t.status === "dikonfirmasi");
      if (confirmedTickets.length > 0) {
        const entries = await Promise.all(
          confirmedTickets.map(async (t) => [
            t.eventId,
            await fetchUnlockedEventMeetingAccess(t.eventId),
          ] as const)
        );
        const map: Record<string, EventMeetingAccess | null> = {};
        for (const [eid, acc] of entries) map[eid] = acc;
        setTicketMeetingMap(map);
      } else {
        setTicketMeetingMap({});
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data dashboard siswa."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadDashboard();
    } else {
      setEnrollments([]);
      setPayments([]);
      setEventTickets([]);
      setTicketMeetingMap({});
    }
  }, [token, loadDashboard]);

  useEffect(() => {
    if (student) {
      setProfileName(student.fullName);
      setProfilePhone(student.phone || "");
    }
  }, [student]);

  // Auto-open upload modal if ?upload=paymentId is present
  useEffect(() => {
    const uploadId = searchParams.get("upload");
    if (uploadId && payments.length > 0 && !uploadTarget) {
      const found = payments.find((p) => p.id === uploadId && p.status !== "disetujui");
      if (found) {
        openUploadModal(found);
      }
    }
  }, [searchParams, payments, uploadTarget]);

  function openUploadModal(pay: BelajarPaymentItem) {
    setUploadTarget(pay);
    setPaymentMethod(pay.paymentMethod || "Transfer Bank");
    setSenderName(pay.senderName || student?.fullName || "");
    setSenderBank(pay.senderBank || "");
    setTransferDate(pay.transferDate || new Date().toISOString().slice(0, 10));
    setNotes(pay.notes || "");
    setFileName("");
    setFileDataUrl("");
    setFileMime("");
    setUploadError(null);
  }

  function closeUploadModal() {
    setUploadTarget(null);
    setUploadError(null);
    if (searchParams.get("upload")) {
      const next = new URLSearchParams(searchParams);
      next.delete("upload");
      setSearchParams(next, { replace: true });
    }
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
    if (!allowed.has(file.type)) {
      setUploadError("Format berkas harus JPG, PNG, WebP, atau PDF.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Ukuran berkas maksimal 5 MB.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFileDataUrl(reader.result);
        setFileName(file.name);
        setFileMime(file.type);
      }
    };
    reader.onerror = () => {
      setUploadError("Gagal membaca berkas yang dipilih.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmitProof(e: FormEvent) {
    e.preventDefault();
    if (!token || !uploadTarget) return;
    if (!fileDataUrl) {
      setUploadError("Silakan pilih berkas bukti pembayaran (JPG, PNG, WebP, atau PDF).");
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const res = await uploadPaymentProof(token, uploadTarget.id, {
        paymentMethod,
        senderName: senderName.trim(),
        senderBank: senderBank.trim(),
        transferDate,
        notes: notes.trim(),
        fileName,
        dataUrl: fileDataUrl,
      });
      notify(res.message);
      closeUploadModal();
      setActiveTab("pembayaran");
      await loadDashboard();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSavingProfile(true);
    setError(null);
    try {
      const res = await updateMyBelajarProfile(token, {
        fullName: profileName.trim(),
        phone: profilePhone.trim(),
      });
      updateStudent(res.student);
      notify("Profil akun berhasil diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui profil.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCopyAccount(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      // Clipboard blocked in some contexts
    }
  }

  if (!token || !student) {
    return (
      <div className="bg-slate-50 py-14 sm:py-20">
        <div className="mx-auto max-w-lg px-4 sm:px-6">
          <BelajarAuthForm />
          <p className="mt-4 text-center text-xs text-slate-500">
            Ingin menjelajahi katalog kelas video terlebih dahulu?{" "}
            <Link to="/belajar" className="font-semibold text-brand-700 hover:underline">
              Lihat Katalog Belajar
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const certificates = enrollments.filter((i) => Boolean(i.certificateCode));
  const activeCount = enrollments.filter((i) => i.accessStatus === "aktif").length;
  const pendingPaymentCount = payments.filter(
    (p) => p.status === "menunggu_pembayaran" || p.status === "menunggu_verifikasi" || p.status === "ditolak"
  ).length;
  const initials = student.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-[75vh] bg-slate-50 pb-16">
      {/* Header Banner */}
      <section className="bg-brand-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {student.avatarUrl && isSafeDisplayUrl(student.avatarUrl) ? (
                <img
                  src={student.avatarUrl}
                  alt={student.fullName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-2xl border border-white/20 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-lg font-bold text-emerald-300">
                  {initials || "S"}
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-emerald-300">
                  Dashboard Siswa ·{" "}
                  {student.authProvider === "google" || student.authProvider === "both"
                    ? "Akun Google SSO"
                    : "Akun Email"}
                </p>
                <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {student.fullName}
                </h1>
                <p className="mt-0.5 text-xs text-slate-300">{student.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/belajar"
                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-brand-950 hover:bg-emerald-400"
              >
                Jelajahi Kelas Video
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          {/* Summary Row */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-xs sm:max-w-2xl sm:grid-cols-4">
            <div>
              <p className="text-slate-400">Kelas Aktif</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {activeCount}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Tiket Event</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {eventTickets.length}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Tagihan Proses</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-300 tabular-nums">
                {pendingPaymentCount}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Sertifikat</p>
              <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {certificates.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Menu dashboard siswa"
          className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
        >
          {[
            { id: "kelas" as DashboardTab, label: `Kelas Saya (${enrollments.length})`, icon: BookOpen },
            { id: "tiket" as DashboardTab, label: `Tiket Event (${eventTickets.length})`, icon: Ticket },
            { id: "pembayaran" as DashboardTab, label: `Riwayat Pembayaran (${payments.length})`, icon: Receipt },
            { id: "sertifikat" as DashboardTab, label: `Sertifikat (${certificates.length})`, icon: Award },
            { id: "profil" as DashboardTab, label: "Profil Akun", icon: User },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? "bg-brand-950 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <BelajarDashboardSkeleton tab={activeTab} />
        ) : (
          <>
            {/* TAB: KELAS SAYA */}
            {activeTab === "kelas" && (
              <div>
                {enrollments.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                    <BookOpen className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
                    <p className="mt-3 text-base font-bold text-slate-900">
                      Belum Ada Kelas yang Diikuti
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Mulai dari kelas gratis Vibe Coding atau pilih kelas video berbayar dengan konfirmasi transfer manual.
                    </p>
                    <Link
                      to="/belajar"
                      className="mt-5 inline-flex rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                    >
                      Buka Katalog Kelas Video
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {enrollments.map((item) => {
                      const matchedPay = payments.find((p) => p.id === item.latestPaymentId);
                      const isRejected = item.latestPaymentStatus === "ditolak";
                      const isWaitingVerify = item.latestPaymentStatus === "menunggu_verifikasi";
                      return (
                        <article
                          key={item.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
                        >
                          <img
                            src={
                              isSafeDisplayUrl(item.courseThumbnail)
                                ? item.courseThumbnail
                                : "/assets/belajar/vibe-coding.jpg"
                            }
                            alt={item.courseTitle}
                            referrerPolicy="no-referrer"
                            className="aspect-square w-full object-cover"
                          />
                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <p className="text-xs text-slate-500">
                                {item.courseCategory} ·{" "}
                                <span
                                  className={
                                    item.accessStatus === "aktif"
                                      ? "font-semibold text-brand-700"
                                      : isRejected
                                      ? "font-semibold text-red-700"
                                      : "font-semibold text-amber-700"
                                  }
                                >
                                  {item.accessStatus === "aktif"
                                    ? "Akses Aktif"
                                    : isRejected
                                    ? "Bukti Ditolak"
                                    : isWaitingVerify
                                    ? "Menunggu Verifikasi Admin"
                                    : item.accessStatus === "menunggu_konfirmasi"
                                    ? "Menunggu Pembayaran"
                                    : "Dibatalkan"}
                                </span>
                              </p>
                              <h3 className="mt-1.5 text-base font-bold text-slate-900">
                                {item.courseTitle}
                              </h3>

                              {item.accessStatus === "aktif" ? (
                                <div className="mt-4 space-y-2.5">
                                  <div>
                                    <div className="flex justify-between text-xs text-slate-600 tabular-nums">
                                      <span>
                                        {item.completedLessons} / {item.totalLessons} materi
                                      </span>
                                      <span className="font-semibold">{item.progressPercent}%</span>
                                    </div>
                                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className="h-full rounded-full bg-brand-700"
                                        style={{ width: `${item.progressPercent}%` }}
                                      />
                                    </div>
                                  </div>
                                  {item.myReview && (
                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-[11px]">
                                      <span className="font-semibold text-amber-900">
                                        Ulasan Anda ·{" "}
                                        <span
                                          className={
                                            item.myReview.isPublished
                                              ? "text-emerald-700"
                                              : "text-amber-700"
                                          }
                                        >
                                          {item.myReview.isPublished
                                            ? "Publik"
                                            : "Menunggu Kurasi"}
                                        </span>
                                      </span>
                                      <StarRatingDisplay rating={item.myReview.rating} size="xs" />
                                    </div>
                                  )}
                                </div>
                              ) : isRejected && item.latestRejectionReason ? (
                                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                                  <strong>Alasan penolakan:</strong> {item.latestRejectionReason}
                                </div>
                              ) : isWaitingVerify ? (
                                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>
                                    Bukti sudah diterima. Menunggu persetujuan admin untuk membuka seluruh video.
                                  </span>
                                </div>
                              ) : (
                                <p className="mt-3 text-xs text-slate-600">
                                  Upload bukti transfer pada tagihan{" "}
                                  <span className="font-mono font-semibold text-slate-900">
                                    {item.latestInvoiceCode || "-"}
                                  </span>{" "}
                                  agar akses kelas diaktifkan admin.
                                </p>
                              )}
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                              <span className="font-mono text-xs text-slate-500 tabular-nums">
                                {item.priceSnapshot <= 0
                                  ? "Gratis"
                                  : formatRupiah(item.priceSnapshot)}
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {item.accessStatus === "aktif" ? (
                                  <>
                                    {item.certificateCode && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedCert(item)}
                                        className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                                      >
                                        Sertifikat
                                      </button>
                                    )}
                                    {(item.progressPercent === 100 ||
                                      Boolean(item.completedAt || item.certificateCode)) && (
                                      <button
                                        type="button"
                                        onClick={() => setReviewTarget(item)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                                      >
                                        <Star
                                          className="h-3.5 w-3.5 fill-amber-400 text-amber-500"
                                          aria-hidden="true"
                                        />
                                        <span>
                                          {item.myReview ? "Ubah Ulasan" : "Beri Ulasan"}
                                        </span>
                                      </button>
                                    )}
                                    <Link
                                      to={`/belajar/${item.courseSlug}/play`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                                    >
                                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Lanjut Belajar</span>
                                    </Link>
                                  </>
                                ) : matchedPay ? (
                                  <button
                                    type="button"
                                    onClick={() => openUploadModal(matchedPay)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                                  >
                                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {isRejected
                                        ? "Upload Ulang"
                                        : isWaitingVerify
                                        ? "Perbarui Bukti"
                                        : "Upload Bukti"}
                                    </span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab("pembayaran")}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                  >
                                    Lihat Tagihan
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: TIKET EVENT */}
            {activeTab === "tiket" && (
              <div>
                {eventTickets.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                    <Ticket className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
                    <p className="mt-3 text-base font-bold text-slate-900">
                      Belum Ada Tiket Event
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Daftar seminar, webinar, atau workshop untuk mendapatkan link Zoom/Google Meet atau Kartu Peserta Digital.
                    </p>
                    <Link
                      to="/event"
                      className="mt-5 inline-flex rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                    >
                      Lihat Jadwal Event
                    </Link>
                  </div>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {eventTickets.map((t) => {
                      const stMeta = getTicketStatusMeta(t.status);
                      const isOnline = t.eventFormat === "Online" || t.eventFormat === "Hybrid";
                      const isOffline = t.eventFormat === "Offline" || t.eventFormat === "Hybrid";
                      const mAccess = ticketMeetingMap[t.eventId];
                      const meetingUrl =
                        mAccess?.meetingUrl && isSafeHttpUrl(mAccess.meetingUrl)
                          ? mAccess.meetingUrl
                          : "";
                      const mapsUrl =
                        mAccess?.googleMapsUrl && isSafeHttpUrl(mAccess.googleMapsUrl)
                          ? mAccess.googleMapsUrl
                          : "";

                      return (
                        <article
                          key={t.id}
                          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-mono font-bold text-slate-900">
                                {t.ticketCode}
                              </span>
                              <span className={`font-bold ${stMeta.className}`}>
                                {stMeta.label}
                              </span>
                            </div>

                            <h3 className="mt-2 text-base font-bold text-slate-900">
                              <Link
                                to={t.eventSlug ? `/event/${t.eventSlug}` : "/event"}
                                className="hover:text-brand-700"
                              >
                                {t.eventTitle}
                              </Link>
                            </h3>

                            <p className="mt-1 text-xs text-slate-600">
                              {t.eventFormat} ·{" "}
                              <span className="font-mono tabular-nums">
                                {t.eventDate}
                                {t.eventTime ? ` (${t.eventTime})` : ""}
                              </span>
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">{t.eventLocation}</p>

                            {t.status === "ditolak" && t.rejectionReason && (
                              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                                <strong>Alasan ditolak:</strong> {t.rejectionReason}
                              </div>
                            )}

                            {t.status === "dikonfirmasi" && isOnline && (
                              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                                <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                                  <Video className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                                  <span>
                                    Akses Meeting ({mAccess?.meetingPlatform || "Zoom / Google Meet"})
                                  </span>
                                </div>
                                {meetingUrl ? (
                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <a
                                      href={meetingUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Buka Link Meeting</span>
                                    </a>
                                    {mAccess?.meetingPasscode && (
                                      <span className="font-mono text-[11px] text-slate-700">
                                        Passcode: <strong>{mAccess.meetingPasscode}</strong>
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <p className="mt-1 text-[11px] text-emerald-900">
                                    Link meeting belum dibagikan oleh panitia.
                                  </p>
                                )}
                              </div>
                            )}

                            {t.status === "dikonfirmasi" && isOffline && mapsUrl && (
                              <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50/50 p-3 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                                    <MapPin className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                                    <span>Lokasi Google Maps</span>
                                  </span>
                                  <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-800"
                                  >
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    <span>Buka Peta</span>
                                  </a>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                            <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                              {t.amount <= 0 ? "Gratis" : formatRupiah(t.amount)}
                            </span>

                            <div className="flex flex-wrap gap-2">
                              {t.hasProof && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewTicketProof(t)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Lihat Bukti</span>
                                </button>
                              )}
                              {(t.status === "menunggu_pembayaran" || t.status === "ditolak") && (
                                <button
                                  type="button"
                                  onClick={() => setTicketProofTarget(t)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                                >
                                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{t.status === "ditolak" ? "Upload Ulang" : "Upload Bukti"}</span>
                                </button>
                              )}
                              {t.status === "dikonfirmasi" && isOffline && (
                                <button
                                  type="button"
                                  onClick={() => setTicketCardTarget(t)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-brand-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-900"
                                >
                                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>
                                    {t.checkedInAt ? "Kartu Peserta (Hadir)" : "Kartu Peserta Digital"}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: RIWAYAT PEMBAYARAN */}
            {activeTab === "pembayaran" && (
              <div className="space-y-6">
                {/* Official Manual Payment Instructions */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <CreditCard className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base font-bold text-slate-900">
                        Panduan Pembayaran Manual
                      </h2>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {paymentInfo?.instructions ||
                          "Transfer sesuai nominal tagihan, lalu upload bukti pembayaran agar admin melakukan verifikasi dan mengaktifkan akses kelas."}
                      </p>

                      {paymentInfo && paymentInfo.accounts.length > 0 ? (
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {paymentInfo.accounts.map((acc, idx) => {
                            const key = `${acc.bankName}-${acc.accountNumber}-${idx}`;
                            return (
                              <div
                                key={key}
                                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-brand-700">
                                    {acc.bankName}
                                  </p>
                                  <p className="mt-0.5 truncate font-mono text-sm font-bold text-slate-900 tabular-nums">
                                    {acc.accountNumber}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-600">
                                    a.n. {acc.accountHolder}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyAccount(acc.accountNumber, key)}
                                  className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
                                  aria-label={`Salin nomor rekening ${acc.bankName}`}
                                >
                                  {copiedKey === key ? (
                                    <Check className="h-4 w-4 text-brand-700" />
                                  ) : (
                                    <Copy className="h-4 w-4" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                          Nomor rekening tujuan belum diatur oleh admin. Admin dapat menambahkannya di menu{" "}
                          <strong>Admin → LMS Kelas Video → Pembayaran</strong>.
                        </p>
                      )}

                      {paymentInfo?.qrisImageUrl && isSafeDisplayUrl(paymentInfo.qrisImageUrl) && (
                        <div className="mt-4">
                          <p className="mb-2 text-xs font-semibold text-slate-700">QRIS Resmi</p>
                          <img
                            src={paymentInfo.qrisImageUrl}
                            alt="Kode QRIS pembayaran resmi"
                            referrerPolicy="no-referrer"
                            className="h-44 w-44 rounded-xl border border-slate-200 bg-white object-contain p-2"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* Payment History Table */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <h2 className="text-base font-bold text-slate-900">
                      Daftar Tagihan &amp; Riwayat Pembayaran
                    </h2>
                  </div>

                  {payments.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      Belum ada riwayat transaksi kelas berbayar. Kelas gratis aktif otomatis tanpa tagihan.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                            <th className="px-5 py-3">Invoice</th>
                            <th className="px-4 py-3">Kelas</th>
                            <th className="px-4 py-3">Nominal</th>
                            <th className="px-4 py-3">Metode</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-5 py-3 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {payments.map((pay) => {
                            const meta = getPaymentStatusMeta(pay.status);
                            return (
                              <tr key={pay.id} className="align-top">
                                <td className="px-5 py-4">
                                  <p className="font-mono font-bold text-slate-900">
                                    {pay.invoiceCode}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-500">
                                    {formatDateId(pay.createdAt)}
                                  </p>
                                </td>
                                <td className="px-4 py-4">
                                  <p className="font-semibold text-slate-900">{pay.courseTitle}</p>
                                  {pay.senderName && (
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                      Pengirim: {pay.senderName}
                                      {pay.senderBank ? ` (${pay.senderBank})` : ""}
                                    </p>
                                  )}
                                  {pay.status === "ditolak" && pay.rejectionReason && (
                                    <p className="mt-1.5 flex items-start gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800">
                                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                      <span>{pay.rejectionReason}</span>
                                    </p>
                                  )}
                                </td>
                                <td className="px-4 py-4 font-mono font-semibold text-slate-900 tabular-nums">
                                  {formatRupiah(pay.amount)}
                                </td>
                                <td className="px-4 py-4 text-slate-600">{pay.paymentMethod}</td>
                                <td className="px-4 py-4">
                                  <span className={`font-semibold ${meta.className}`}>
                                    {meta.label}
                                  </span>
                                  {pay.reviewedAt && pay.status === "disetujui" && (
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                      {formatDateId(pay.reviewedAt)}
                                    </p>
                                  )}
                                </td>
                                <td className="px-5 py-4 text-right">
                                  <div className="inline-flex flex-wrap justify-end gap-2">
                                    {pay.hasProof && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewPayment(pay)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                      >
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Lihat Bukti</span>
                                      </button>
                                    )}
                                    {pay.status !== "disetujui" && (
                                      <button
                                        type="button"
                                        onClick={() => openUploadModal(pay)}
                                        className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-800"
                                      >
                                        <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>
                                          {pay.status === "ditolak"
                                            ? "Upload Ulang"
                                            : pay.hasProof
                                            ? "Ganti Bukti"
                                            : "Upload Bukti"}
                                        </span>
                                      </button>
                                    )}
                                    {pay.status === "disetujui" && (
                                      <Link
                                        to={`/belajar/${pay.courseSlug}/play`}
                                        className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-800"
                                      >
                                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Buka Kelas</span>
                                      </Link>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB: SERTIFIKAT */}
            {activeTab === "sertifikat" && (
              <div>
                {certificates.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                    <Award className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
                    <p className="mt-3 text-base font-bold text-slate-900">
                      Belum Ada Sertifikat
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Selesaikan 100% materi video pada kelas aktif untuk membuka kode sertifikat kelulusan otomatis.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {certificates.map((cert) => (
                      <button
                        key={`cert-${cert.id}`}
                        type="button"
                        onClick={() => setSelectedCert(cert)}
                        className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-brand-300"
                      >
                        <Award
                          className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-bold text-slate-900">{cert.courseTitle}</p>
                          <p className="mt-1 font-mono text-xs text-brand-800">
                            {cert.certificateCode}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: PROFIL AKUN */}
            {activeTab === "profil" && (
              <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">Profil Akun Siswa</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Nama lengkap digunakan pada sertifikat kelulusan dan bukti pendaftaran kelas.
                </p>

                <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Alamat Email
                    </label>
                    <input
                      type="email"
                      disabled
                      value={student.email}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-full-name"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="profile-full-name"
                      type="text"
                      required
                      minLength={2}
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Nomor WhatsApp
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savingProfile ? "Menyimpan..." : "Simpan Perubahan"}</span>
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>

      {/* UPLOAD PROOF MODAL */}
      {uploadTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={closeUploadModal}
          role="dialog"
          aria-modal="true"
          aria-label="Upload bukti pembayaran"
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Upload Bukti Pembayaran
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  <span className="font-mono font-semibold text-slate-900">
                    {uploadTarget.invoiceCode}
                  </span>{" "}
                  · {formatRupiah(uploadTarget.amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={closeUploadModal}
                aria-label="Tutup form upload"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">{uploadTarget.courseTitle}</p>
              <p className="mt-0.5 text-slate-600">
                Setelah diunggah, admin akan memeriksa bukti pembayaran Anda dan mengaktifkan akses kelas.
              </p>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {uploadError}
              </div>
            )}

            <form onSubmit={handleSubmitProof} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Metode Pembayaran
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tanggal Transfer
                  </label>
                  <input
                    type="date"
                    required
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Pengirim
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Nama pemilik rekening"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Bank / E-Wallet Asal
                  </label>
                  <input
                    type="text"
                    value={senderBank}
                    onChange={(e) => setSenderBank(e.target.value)}
                    placeholder="BCA / Mandiri / GoPay"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Berkas Bukti Transfer (JPG, PNG, WebP, PDF · maks. 5 MB)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileSelect}
                  className="block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-800"
                />
                {fileDataUrl && (
                  <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                    <p className="truncate text-[11px] font-medium text-slate-700">
                      Berkas dipilih: {fileName}
                    </p>
                    {fileMime.startsWith("image/") && (
                      <img
                        src={fileDataUrl}
                        alt="Pratinjau bukti pembayaran"
                        className="mt-2 max-h-40 w-auto rounded-lg border border-slate-200 bg-white object-contain"
                      />
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Transfer dari rekening berbeda a.n. ..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeUploadModal}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                >
                  <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploading ? "Mengunggah..." : "Kirim Bukti Pembayaran"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SECURE PROOF PREVIEW MODAL */}
      {previewPayment && (
        <ProofPreviewModal
          url={`/api/belajar/my/payments/${encodeURIComponent(previewPayment.id)}/proof`}
          token={token}
          title={`Bukti Pembayaran ${previewPayment.invoiceCode}`}
          subtitle={`${previewPayment.courseTitle} · ${formatRupiah(previewPayment.amount)}`}
          onClose={() => setPreviewPayment(null)}
        />
      )}

      {/* CERTIFICATE MODAL */}
      {selectedCert && (
        <CertificatePreviewModal
          data={{
            studentName: student.fullName,
            courseTitle: selectedCert.courseTitle,
            certificateCode: selectedCert.certificateCode,
            completedAt: selectedCert.completedAt ?? undefined,
          }}
          hasReviewed={Boolean(selectedCert.myReview)}
          onOpenReview={() => {
            const target = selectedCert;
            setSelectedCert(null);
            setReviewTarget(target);
          }}
          onClose={() => setSelectedCert(null)}
        />
      )}

      {/* COURSE REVIEW MODAL */}
      {reviewTarget && (
        <CourseReviewModal
          token={token}
          courseId={reviewTarget.courseId}
          courseTitle={reviewTarget.courseTitle}
          existingReview={reviewTarget.myReview}
          isJustCompleted
          onSaved={(_saved, message) => {
            setReviewTarget(null);
            notify(message);
            void loadDashboard();
          }}
          onDeleted={() => {
            setReviewTarget(null);
            notify("Ulasan kelas berhasil dihapus.");
            void loadDashboard();
          }}
          onClose={() => setReviewTarget(null)}
        />
      )}

      {/* EVENT TICKET PROOF UPLOAD MODAL */}
      {ticketProofTarget && (
        <EventTicketProofModal
          ticket={ticketProofTarget}
          onSuccess={(_updated, message) => {
            setTicketProofTarget(null);
            notify(message);
            void loadDashboard();
          }}
          onClose={() => setTicketProofTarget(null)}
        />
      )}

      {/* EVENT TICKET PROOF PREVIEW MODAL */}
      {previewTicketProof && (
        <ProofPreviewModal
          url={`event-ticket-proof://${encodeURIComponent(previewTicketProof.id)}`}
          token={token}
          title={`Bukti Pembayaran ${previewTicketProof.ticketCode}`}
          subtitle={`${previewTicketProof.eventTitle} · ${formatRupiah(previewTicketProof.amount)}`}
          onClose={() => setPreviewTicketProof(null)}
        />
      )}

      {/* DIGITAL PARTICIPANT CARD MODAL */}
      {ticketCardTarget && (
        <EventTicketCardModal
          ticket={ticketCardTarget}
          googleMapsUrl={ticketMeetingMap[ticketCardTarget.eventId]?.googleMapsUrl}
          onClose={() => setTicketCardTarget(null)}
        />
      )}
    </div>
  );
}
