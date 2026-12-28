import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Database,
  Download,
  ExternalLink,
  HelpCircle,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Settings,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AdminAuthGate } from "../components/admin/AdminAuthGate";
import { BelajarManager } from "../components/admin/BelajarManager";
import { CoursesManager } from "../components/admin/CoursesManager";
import { DocumentationManager } from "../components/admin/DocumentationManager";
import { EventsManager } from "../components/admin/EventsManager";
import { FaqsManager } from "../components/admin/FaqsManager";
import { InquiriesManager } from "../components/admin/InquiriesManager";
import { MentorsManager } from "../components/admin/MentorsManager";
import { SettingsManager } from "../components/admin/SettingsManager";
import { UsersManager } from "../components/admin/UsersManager";
import { useSiteData } from "../context/SiteDataContext";
import {
  downloadAdminBackup,
  fetchAdminOverview,
  logoutAdmin,
  type AdminOverviewResponse,
} from "../lib/api";
import { usePageSeo } from "../lib/seo";

type AdminTab =
  | "overview"
  | "courses"
  | "belajar"
  | "users"
  | "documentation"
  | "events"
  | "mentors"
  | "faqs"
  | "inquiries"
  | "settings";

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "courses", label: "Program & Kursus", icon: BookOpen },
  { id: "belajar", label: "LMS Kelas Video", icon: PlayCircle },
  { id: "users", label: "Manajemen User", icon: UserCog },
  { id: "documentation", label: "Dokumentasi", icon: Images },
  { id: "events", label: "Event & Seminar", icon: CalendarDays },
  { id: "mentors", label: "Mentor", icon: Users },
  { id: "faqs", label: "FAQ Beranda", icon: HelpCircle },
  { id: "inquiries", label: "Kotak Masuk", icon: Inbox },
  { id: "settings", label: "Pengaturan", icon: Settings },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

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
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);

  const { refreshSiteData } = useSiteData();

  const loadOverview = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetchAdminOverview(token);
      setOverview(res);
    } catch {
      // Keep UI usable
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadOverview();
    }
  }, [token, loadOverview]);

  const handleDataChange = useCallback(() => {
    void loadOverview();
    void refreshSiteData();
  }, [loadOverview, refreshSiteData]);

  async function handleLogout() {
    if (token) {
      try {
        await logoutAdmin(token);
      } catch {
        // Ignore network errors on logout
      }
    }
    setToken(null);
    setOverview(null);
    setActiveTab("overview");
  }

  async function handleBackup() {
    if (!token) return;
    setBackupLoading(true);
    setBackupError(null);
    try {
      await downloadAdminBackup(token);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : "Gagal mengunduh cadangan JSON."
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
              SQLite Dashboard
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
              {overview
                ? `${overview.database.filename} · ${formatBytes(overview.database.sizeBytes)}`
                : "SQLite"}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {backupError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800">
                {backupError}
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
              </div>
            )}

            {activeTab === "courses" && (
              <CoursesManager token={token} onDataChange={handleDataChange} />
            )}
            {activeTab === "belajar" && <BelajarManager token={token} />}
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
            {activeTab === "settings" && (
              <SettingsManager token={token} onDataChange={handleDataChange} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
