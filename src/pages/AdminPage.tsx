import { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  Database,
  DatabaseBackup,
  Download,
  ExternalLink,
  HelpCircle,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  RefreshCw,
  Settings,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AdminAuthGate } from "../components/admin/AdminAuthGate";
import { BackupManager } from "../components/admin/BackupManager";
import { BelajarManager } from "../components/admin/BelajarManager";
import { CertificatesManager } from "../components/admin/CertificatesManager";
import { CoursesManager } from "../components/admin/CoursesManager";
import { DocumentationManager } from "../components/admin/DocumentationManager";
import { EventsManager } from "../components/admin/EventsManager";
import { FaqsManager } from "../components/admin/FaqsManager";
import { InquiriesManager } from "../components/admin/InquiriesManager";
import { MentorsManager } from "../components/admin/MentorsManager";
import { ReportsManager } from "../components/admin/ReportsManager";
import { SettingsManager } from "../components/admin/SettingsManager";
import { UsersManager } from "../components/admin/UsersManager";
import { AdminOverviewSkeleton } from "../components/shared/Skeleton";
import { broadcastSiteDataUpdated, useSiteData } from "../context/SiteDataContext";
import {
  downloadAdminBackup,
  fetchAdminOverview,
  formatReadableError,
  hasSiteProfileInFirestore,
  logoutAdmin,
  seedAllInitialDataToFirestore,
  type AdminOverviewResponse,
} from "../lib/api";
import { signOutFirebaseClient } from "../lib/firebaseAuth";
import { usePageSeo } from "../lib/seo";

type AdminTab =
  | "overview"
  | "reports"
  | "courses"
  | "belajar"
  | "certificates"
  | "users"
  | "documentation"
  | "events"
  | "mentors"
  | "faqs"
  | "inquiries"
  | "backup"
  | "settings";

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "reports", label: "Laporan & Keuangan", icon: BarChart3 },
  { id: "courses", label: "Program & Kursus", icon: BookOpen },
  { id: "belajar", label: "LMS Kelas Video", icon: PlayCircle },
  { id: "certificates", label: "Sertifikat Otomatis", icon: Award },
  { id: "users", label: "Manajemen User", icon: UserCog },
  { id: "documentation", label: "Dokumentasi", icon: Images },
  { id: "events", label: "Event & Seminar", icon: CalendarDays },
  { id: "mentors", label: "Mentor", icon: Users },
  { id: "faqs", label: "FAQ Beranda", icon: HelpCircle },
  { id: "inquiries", label: "Kotak Masuk", icon: Inbox },
  { id: "backup", label: "Backup & Restore", icon: DatabaseBackup },
  { id: "settings", label: "Pengaturan", icon: Settings },
];

export function AdminPage() {
  usePageSeo({
    title: "Admin Dashboard | PT ARIDEV STUDIO CREATIVE",
    description: "Panel administrasi internal PT ARIDEV STUDIO CREATIVE.",
    canonicalPath: "/admin",
    noIndex: true,
  });

  // Bearer token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [adminLabel, setAdminLabel] = useState<string>("Admin");
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const autoSeededRef = useRef(false);

  const { refreshSiteData } = useSiteData();

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setOverviewLoading(true);
    try {
      const res = await fetchAdminOverview(token);
      setOverview(res);
      setOverviewError(null);
    } catch (err) {
      setOverviewError(
        formatReadableError(err, "Gagal memuat ringkasan dashboard dari Firebase Firestore.")
      );
    } finally {
      setOverviewLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token && activeTab === "overview") {
      void loadOverview();
    }
  }, [token, activeTab, loadOverview]);

  const handleDataChange = useCallback(() => {
    void loadOverview();
    void refreshSiteData();
    broadcastSiteDataUpdated();
  }, [loadOverview, refreshSiteData]);

  const formatSeedSummary = useCallback(
    (counts: Awaited<ReturnType<typeof seedAllInitialDataToFirestore>>["counts"]) =>
      `Sinkronisasi selesai: ${counts.courses} program, ${counts.documentation} dokumentasi, ${counts.events} event, ${counts.mentors} mentor, ${counts.faqs} FAQ, pengaturan pembayaran, serta ${counts.belajarCourses} kelas LMS (${counts.belajarChapters} bab, ${counts.belajarLessons} materi) sudah tersedia di Firebase Firestore.`,
    []
  );

  // Auto-migrate initial seed data once only when Firestore is completely uninitialized
  useEffect(() => {
    if (!token || !overview || overviewError || autoSeededRef.current) return;
    const isEmpty =
      overview.stats.courses === 0 &&
      overview.stats.documentation === 0 &&
      overview.stats.events === 0 &&
      overview.stats.mentors === 0 &&
      overview.stats.faqs === 0;
    if (!isEmpty) {
      autoSeededRef.current = true;
      return;
    }

    autoSeededRef.current = true;
    let cancelled = false;
    void hasSiteProfileInFirestore().then((alreadyInitialized) => {
      if (cancelled || alreadyInitialized) return;
      setSeeding(true);
      setBackupError(null);
      setSeedMessage("Database Firestore masih kosong. Memindahkan data awal otomatis...");

      void seedAllInitialDataToFirestore()
        .then((res) => {
          if (cancelled) return;
          setSeedMessage(formatSeedSummary(res.counts));
          handleDataChange();
        })
        .catch((err) => {
          if (cancelled) return;
          setSeedMessage(null);
          setBackupError(
            formatReadableError(err, "Gagal memindahkan data awal ke Firebase Firestore.")
          );
        })
        .finally(() => {
          if (!cancelled) setSeeding(false);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [token, overview, overviewError, formatSeedSummary, handleDataChange]);

  async function handleLogout() {
    if (token) {
      try {
        await logoutAdmin(token);
      } catch {
        // Ignore errors on logout
      }
    }
    await signOutFirebaseClient();
    autoSeededRef.current = false;
    setToken(null);
    setOverview(null);
    setOverviewError(null);
    setBackupError(null);
    setSeedMessage(null);
    setActiveTab("overview");
  }

  async function handleSeedFirestore() {
    if (!token) return;
    setSeeding(true);
    setBackupError(null);
    setSeedMessage(null);
    try {
      const res = await seedAllInitialDataToFirestore();
      setSeedMessage(formatSeedSummary(res.counts));
      handleDataChange();
    } catch (err) {
      setBackupError(
        formatReadableError(err, "Gagal menyinkronkan data awal ke Firestore.")
      );
    } finally {
      setSeeding(false);
    }
  }

  async function handleBackup() {
    if (!token) return;
    setBackupLoading(true);
    setBackupError(null);
    try {
      await downloadAdminBackup(token);
    } catch (err) {
      setBackupError(
        formatReadableError(err, "Gagal mengunduh cadangan JSON.")
      );
    } finally {
      setBackupLoading(false);
    }
  }

  if (!token) {
    return (
      <AdminAuthGate
        onAuthenticated={(newToken, label) => {
          setToken(newToken);
          setAdminLabel(label);
        }}
      />
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-brand-950 text-slate-200">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link to="/" className="space-y-0.5">
            <span className="block text-sm font-bold tracking-tight text-white">
              ARIDEV ADMIN
            </span>
            <span className="block font-mono text-[10px] text-brand-400">
              Firebase Firestore
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu admin" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === "inquiries" && overview?.stats.newInquiries
                ? overview.stats.newInquiries
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-700 text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {badge > 0 && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={() => void handleSeedFirestore()}
          disabled={seeding}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-emerald-300 hover:bg-white/5 hover:text-emerald-200 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 shrink-0 ${seeding ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{seeding ? "Menyinkronkan..." : "Sinkronkan Data Awal"}</span>
        </button>

        <button
          type="button"
          onClick={handleBackup}
          disabled={backupLoading}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white disabled:opacity-60"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{backupLoading ? "Menyiapkan..." : "Unduh Backup JSON"}</span>
        </button>

        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Lihat Website</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-red-300 hover:bg-red-950/50 hover:text-red-200"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Keluar ({adminLabel})</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="h-full w-72 max-w-[85vw] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
              aria-label="Buka menu navigasi admin"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </p>
              <p className="text-[11px] text-slate-500">
                Masuk sebagai {adminLabel}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
            <Database className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
            <span className="font-mono">
              {overview?.database.engine ?? "Firebase Firestore"}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {overviewError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-900"
              >
                <span>{overviewError}</span>
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Coba Muat Ulang
                </button>
              </div>
            )}
            {backupError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
                {backupError}
              </div>
            )}
            {seedMessage && (
              <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
                {seedMessage}
              </div>
            )}

            {activeTab === "overview" && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Ringkasan Dashboard
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Kelola seluruh program, dokumentasi, event, mentor, FAQ, dan pesan masuk secara langsung.
                  </p>
                </div>

                {overviewLoading && !overview ? (
                  <AdminOverviewSkeleton />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                  {[
                    {
                      label: "Program & Kursus",
                      value: overview?.stats.courses ?? "–",
                      sub: `${overview?.stats.publishedCourses ?? 0} terbit`,
                      tab: "courses" as AdminTab,
                    },
                    {
                      label: "Dokumentasi",
                      value: overview?.stats.documentation ?? "–",
                      sub: "Foto & portofolio",
                      tab: "documentation" as AdminTab,
                    },
                    {
                      label: "Event & Seminar",
                      value: overview?.stats.events ?? "–",
                      sub: "Agenda & arsip",
                      tab: "events" as AdminTab,
                    },
                    {
                      label: "Pengguna LMS",
                      value: overview?.stats.users ?? "–",
                      sub:
                        overview?.stats.pendingPayments
                          ? `${overview.stats.pendingPayments} bukti perlu cek`
                          : "Siswa terdaftar",
                      tab: "users" as AdminTab,
                    },
                    {
                      label: "Pesan Baru",
                      value: overview?.stats.newInquiries ?? "–",
                      sub: `dari ${overview?.stats.inquiries ?? 0} total`,
                      tab: "inquiries" as AdminTab,
                    },
                  ].map((card) => (
                    <button
                      key={card.label}
                      type="button"
                      onClick={() => setActiveTab(card.tab)}
                      className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-brand-300"
                    >
                      <p className="text-xs font-semibold text-slate-500">
                        {card.label}
                      </p>
                      <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
                        {card.value}
                      </p>
                      <p className="mt-1 text-xs text-brand-700">{card.sub}</p>
                    </button>
                  ))}
                </div>

                {/* Quick Actions */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Aksi Cepat
                  </h2>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("courses")}
                      className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                    >
                      + Kelola Program &amp; Kursus
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("belajar")}
                      className="rounded-lg bg-brand-950 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-brand-900"
                    >
                      + Kelola LMS Kelas Video
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("users")}
                      className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                    >
                      Manajemen User ({overview?.stats.users ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("reports")}
                      className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      Laporan &amp; Keuangan (Excel)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("documentation")}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      + Tambah Dokumentasi
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("events")}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      + Tambah Event
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("mentors")}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Kelola Mentor ({overview?.stats.mentors ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("faqs")}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Kelola FAQ ({overview?.stats.faqs ?? 0})
                    </button>
                  </div>
                </div>

                {/* Recent Inquiries */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      Pesan Konsultasi Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("inquiries")}
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Lihat Semua →
                    </button>
                  </div>

                  {overview && overview.recentInquiries.length > 0 ? (
                    <div className="mt-4 divide-y divide-slate-100">
                      {overview.recentInquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {inq.fullName}{" "}
                              <span className="font-normal text-slate-500">
                                · {inq.interest}
                              </span>
                            </p>
                            <p className="line-clamp-1 text-xs text-slate-600">
                              {inq.message}
                            </p>
                          </div>
                          <span className="w-fit shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                            {inq.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">
                      Belum ada pesan masuk dari formulir Kontak.
                    </p>
                  )}
                </div>
                  </>
                )}
              </div>
            )}

            {activeTab === "reports" && <ReportsManager />}
            {activeTab === "courses" && (
              <CoursesManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "belajar" && <BelajarManager token={token} />}
            {activeTab === "certificates" && <CertificatesManager />}
            {activeTab === "users" && (
              <UsersManager token={token} onDataChange={loadOverview} />
            )}
            {activeTab === "documentation" && (
              <DocumentationManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "events" && (
              <EventsManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "mentors" && (
              <MentorsManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "faqs" && (
              <FaqsManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "inquiries" && (
              <InquiriesManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "backup" && (
              <BackupManager onDataChange={handleDataChange} />
            )}
            {activeTab === "settings" && (
              <SettingsManager token={token} onDataChange={handleDataChange} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
