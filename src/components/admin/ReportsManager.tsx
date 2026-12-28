import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  RefreshCw,
  Search,
} from "lucide-react";
import { formatReadableError } from "../../lib/api";
import {
  exportAdminReportToExcel,
  fetchAdminReportData,
  getEnrollmentStatusLabel,
  getInquiryStatusLabel,
  getPaymentStatusLabel,
  type AdminReportSnapshot,
  type ReportDateFilter,
} from "../../lib/reportsApi";
import { formatRupiah } from "../../lib/utils";

type ReportSubTab = "overview" | "finance" | "lms" | "inquiries";
type DatePreset = "all" | "this_month" | "last_3m" | "this_year" | "custom";

function formatShortDateId(iso: string): string {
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

function getPresetDates(preset: DatePreset): ReportDateFilter {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  if (preset === "this_month") {
    return {
      dateFrom: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`,
      dateTo: today,
    };
  }
  if (preset === "last_3m") {
    const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    return {
      dateFrom: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-01`,
      dateTo: today,
    };
  }
  if (preset === "this_year") {
    return {
      dateFrom: `${now.getFullYear()}-01-01`,
      dateTo: today,
    };
  }
  return {};
}

const STATUS_COLORS: Record<string, string> = {
  Disetujui: "#047857",
  "Menunggu Verifikasi": "#d97706",
  "Belum Bayar": "#64748b",
  Ditolak: "#dc2626",
};

export function ReportsManager() {
  const [preset, setPreset] = useState<DatePreset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [subTab, setSubTab] = useState<ReportSubTab>("overview");

  const [report, setReport] = useState<AdminReportSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Filters per sub-tab
  const [paySearch, setPaySearch] = useState("");
  const [payStatus, setPayStatus] = useState("all");
  const [enrSearch, setEnrSearch] = useState("");
  const [enrStatus, setEnrStatus] = useState("all");
  const [inqStatus, setInqStatus] = useState("all");

  const activeFilter = useMemo<ReportDateFilter>(() => {
    if (preset === "custom") {
      return {
        dateFrom: customFrom || undefined,
        dateTo: customTo || undefined,
      };
    }
    return getPresetDates(preset);
  }, [preset, customFrom, customTo]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminReportData(activeFilter);
      setReport(data);
    } catch (err) {
      setError(
        formatReadableError(err, "Gagal memuat data laporan dari Firebase Firestore.")
      );
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  async function handleExport(scope: "all" | "finance" | "lms" | "inquiries") {
    if (!report) return;
    setExporting(true);
    setExportNotice(null);
    setError(null);
    try {
      const fileName = await exportAdminReportToExcel(report, scope);
      setExportNotice(`Laporan Excel berhasil diunduh: ${fileName}`);
    } catch (err) {
      setError(formatReadableError(err, "Gagal mengekspor laporan ke Excel."));
    } finally {
      setExporting(false);
    }
  }

  const filteredPayments = useMemo(() => {
    if (!report) return [];
    const q = paySearch.trim().toLowerCase();
    return report.payments.filter((p) => {
      if (payStatus !== "all" && p.status !== payStatus) return false;
      if (!q) return true;
      return (
        p.invoiceCode.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentEmail.toLowerCase().includes(q) ||
        p.courseTitle.toLowerCase().includes(q) ||
        p.senderBank.toLowerCase().includes(q) ||
        p.senderName.toLowerCase().includes(q)
      );
    });
  }, [report, paySearch, payStatus]);

  const filteredPaymentsSum = useMemo(
    () => filteredPayments.reduce((s, p) => s + p.amount, 0),
    [filteredPayments]
  );

  const filteredEnrollments = useMemo(() => {
    if (!report) return [];
    const q = enrSearch.trim().toLowerCase();
    return report.enrollments.filter((e) => {
      if (enrStatus === "certified" && !e.certificateCode) return false;
      if (enrStatus !== "all" && enrStatus !== "certified" && e.accessStatus !== enrStatus)
        return false;
      if (!q) return true;
      return (
        e.studentName.toLowerCase().includes(q) ||
        e.studentEmail.toLowerCase().includes(q) ||
        e.courseTitle.toLowerCase().includes(q) ||
        e.certificateCode.toLowerCase().includes(q)
      );
    });
  }, [report, enrSearch, enrStatus]);

  const filteredInquiries = useMemo(() => {
    if (!report) return [];
    if (inqStatus === "all") return report.inquiries;
    return report.inquiries.filter((q) => q.status === inqStatus);
  }, [report, inqStatus]);

  const paymentStatusPie = useMemo(() => {
    if (!report) return [];
    return [
      { name: "Disetujui", value: report.kpis.paidCount },
      { name: "Menunggu Verifikasi", value: report.kpis.pendingVerificationCount },
      { name: "Belum Bayar", value: report.kpis.unpaidCount },
      { name: "Ditolak", value: report.kpis.rejectedCount },
    ].filter((item) => item.value > 0);
  }, [report]);

  const topCoursesChart = useMemo(() => {
    if (!report) return [];
    return report.courseFinance.slice(0, 6).map((c) => ({
      name: c.title.length > 22 ? `${c.title.slice(0, 22)}…` : c.title,
      Lunas: c.revenueApproved,
      Pending: c.revenuePending,
    }));
  }, [report]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Laporan &amp; Keuangan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rekapitulasi pendapatan, status pembayaran, progres siswa LMS, kotak masuk, dan katalog konten langsung dari Firebase Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadReport()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Muat Ulang</span>
          </button>

          <button
            type="button"
            disabled={exporting || loading || !report}
            onClick={() => void handleExport("all")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>{exporting ? "Menyiapkan Excel..." : "Export Lengkap (.xlsx)"}</span>
          </button>
        </div>
      </div>

      {/* Period Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="mr-1 h-4 w-4 text-slate-400" aria-hidden="true" />
          {[
            { id: "all" as DatePreset, label: "Semua Waktu" },
            { id: "this_month" as DatePreset, label: "Bulan Ini" },
            { id: "last_3m" as DatePreset, label: "3 Bulan Terakhir" },
            { id: "this_year" as DatePreset, label: "Tahun Ini" },
            { id: "custom" as DatePreset, label: "Pilih Tanggal" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                preset === p.id
                  ? "bg-brand-950 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              aria-label="Tanggal mulai"
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
            <span className="text-slate-500">s.d.</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              aria-label="Tanggal akhir"
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
        )}
      </div>

      {exportNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{exportNotice}</span>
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

      {/* Executive KPI Cards */}
      {loading && !report ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
              <p className="text-xs font-semibold text-emerald-900">
                Pendapatan Lunas (Disetujui)
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-950 tabular-nums">
                {formatRupiah(report.kpis.totalRevenueApproved)}
              </p>
              <p className="mt-1 text-xs text-emerald-800 tabular-nums">
                {report.kpis.paidCount} transaksi · Rata-rata{" "}
                {formatRupiah(report.kpis.averageOrderValue)}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
              <p className="text-xs font-semibold text-amber-900">
                Menunggu Verifikasi
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-950 tabular-nums">
                {formatRupiah(report.kpis.pendingVerificationAmount)}
              </p>
              <p className="mt-1 text-xs text-amber-800 tabular-nums">
                {report.kpis.pendingVerificationCount} invoice perlu dicek
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">
                Belum Bayar &amp; Ditolak
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {formatRupiah(report.kpis.unpaidAmount + report.kpis.rejectedAmount)}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {report.kpis.unpaidCount} belum bayar · {report.kpis.rejectedCount} ditolak
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">
                Siswa &amp; Konversi
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {report.kpis.totalStudents}{" "}
                <span className="text-sm font-semibold text-slate-500">siswa</span>
              </p>
              <p className="mt-1 text-xs text-brand-700 tabular-nums">
                {report.kpis.conversionRate}% lunas · {report.kpis.certificatesIssued} sertifikat
              </p>
            </div>
          </div>

          {/* Sub-tab switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "overview" as ReportSubTab, label: "Ringkasan & Grafik" },
                {
                  id: "finance" as ReportSubTab,
                  label: `Transaksi Keuangan (${report.payments.length})`,
                },
                {
                  id: "lms" as ReportSubTab,
                  label: `Siswa & Progres (${report.enrollments.length})`,
                },
                {
                  id: "inquiries" as ReportSubTab,
                  label: `Kotak Masuk & Konten (${report.inquiries.length})`,
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    subTab === t.id
                      ? "bg-brand-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {subTab !== "overview" && (
              <button
                type="button"
                disabled={exporting}
                onClick={() =>
                  void handleExport(
                    subTab === "finance"
                      ? "finance"
                      : subTab === "lms"
                      ? "lms"
                      : "inquiries"
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Tab Ini (.xlsx)</span>
              </button>
            )}
          </div>

          {/* SUB-TAB: OVERVIEW & CHARTS */}
          {subTab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-3">
                {/* Monthly Revenue Chart */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
                  <h2 className="text-base font-bold text-slate-900">
                    Tren Pendapatan Bulanan
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Perbandingan nominal lunas, menunggu verifikasi, dan ditolak per bulan.
                  </p>
                  {report.monthlyFinance.length === 0 ? (
                    <div className="mt-6 flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
                      Belum ada transaksi pembayaran atau pendaftaran baru pada periode ini.
                    </div>
                  ) : (
                    <div className="mt-4 h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={report.monthlyFinance}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v: number) =>
                              v >= 1_000_000
                                ? `${(v / 1_000_000).toFixed(1)}jt`
                                : v >= 1_000
                                ? `${Math.round(v / 1_000)}rb`
                                : String(v)
                            }
                          />
                          <Tooltip
                            formatter={(val: unknown) => formatRupiah(Number(val ?? 0))}
                          />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar
                            dataKey="revenueApproved"
                            name="Lunas"
                            fill="#047857"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="pendingAmount"
                            name="Menunggu Verifikasi"
                            fill="#d97706"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="rejectedAmount"
                            name="Ditolak"
                            fill="#dc2626"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Payment Status Distribution */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Status Pembayaran
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Distribusi jumlah invoice pada periode aktif.
                  </p>
                  {paymentStatusPie.length === 0 ? (
                    <div className="mt-6 flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
                      Belum ada invoice pada periode ini.
                    </div>
                  ) : (
                    <div className="mt-4 h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={paymentStatusPie}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="45%"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={3}
                          >
                            {paymentStatusPie.map((entry) => (
                              <Cell
                                key={entry.name}
                                fill={STATUS_COLORS[entry.name] ?? "#64748b"}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* Revenue per Course + Method breakdown */}
              <div className="grid gap-6 xl:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Pendapatan per Kelas Video LMS
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Ringkasan performa kelas teratas berdasarkan nilai pembayaran.
                  </p>
                  {topCoursesChart.length === 0 ? (
                    <p className="mt-6 text-xs text-slate-500">
                      Belum ada data kelas LMS.
                    </p>
                  ) : (
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={topCoursesChart}
                          layout="vertical"
                          margin={{ left: 8, right: 16 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 10 }}
                            tickFormatter={(v: number) =>
                              v >= 1_000_000
                                ? `${(v / 1_000_000).toFixed(1)}jt`
                                : v >= 1_000
                                ? `${Math.round(v / 1_000)}rb`
                                : String(v)
                            }
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={130}
                            tick={{ fontSize: 11 }}
                          />
                          <Tooltip
                            formatter={(val: unknown) => formatRupiah(Number(val ?? 0))}
                          />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="Lunas" fill="#047857" radius={[0, 4, 4, 0]} />
                          <Bar dataKey="Pending" fill="#d97706" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Payment Method Table */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-bold text-slate-900">
                    Rekap per Metode Pembayaran
                  </h2>
                  <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                          <th className="px-3.5 py-2.5">Metode</th>
                          <th className="px-3.5 py-2.5 text-right">Tx</th>
                          <th className="px-3.5 py-2.5 text-right">Lunas</th>
                          <th className="px-3.5 py-2.5 text-right">Pending</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {report.methodFinance.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                              Belum ada transaksi pembayaran tercatat.
                            </td>
                          </tr>
                        ) : (
                          report.methodFinance.map((m) => (
                            <tr key={m.method}>
                              <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                                {m.method}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono">
                                {m.paidCount}/{m.txCount}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-emerald-800">
                                {formatRupiah(m.revenueApproved)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-amber-800">
                                {formatRupiah(m.pendingAmount)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Quick Operational Summary */}
                  <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
                    {[
                      {
                        label: "Program Terbit",
                        val: `${report.kpis.publishedPrograms}/${report.kpis.totalPrograms}`,
                      },
                      {
                        label: "Event Terbit",
                        val: `${report.kpis.publishedEvents}/${report.kpis.totalEvents}`,
                      },
                      {
                        label: "Pesan Baru",
                        val: `${report.kpis.newInquiries}/${report.kpis.totalInquiries}`,
                      },
                    ].map((x) => (
                      <div
                        key={x.label}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center"
                      >
                        <p className="text-[11px] font-semibold text-slate-500">{x.label}</p>
                        <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                          {x.val}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Full Course Finance Table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">
                  Rincian Keuangan per Kelas Video LMS
                </h2>
                <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                        <th className="px-4 py-3">Kelas</th>
                        <th className="px-4 py-3 text-right">Harga Katalog</th>
                        <th className="px-4 py-3 text-right">Daftar / Aktif</th>
                        <th className="px-4 py-3 text-right">Sertifikat</th>
                        <th className="px-4 py-3 text-right">Tx Lunas</th>
                        <th className="px-4 py-3 text-right">Pendapatan Lunas</th>
                        <th className="px-4 py-3 text-right">Pending</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {report.courseFinance.map((c) => (
                        <tr key={c.courseId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{c.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {c.category} · {c.level} ·{" "}
                              {c.isPublished ? "Terbit" : "Draft"}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {c.price <= 0 ? "Gratis" : formatRupiah(c.price)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {c.enrolledCount} / {c.activeCount}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {c.certificateCount}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{c.paidCount}</td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-800">
                            {formatRupiah(c.revenueApproved)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-amber-800">
                            {formatRupiah(c.revenuePending)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB: FINANCE LEDGER */}
          {subTab === "finance" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={paySearch}
                    onChange={(e) => setPaySearch(e.target.value)}
                    placeholder="Cari invoice, siswa, kelas, bank..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "Semua" },
                    { id: "disetujui", label: "Lunas" },
                    { id: "menunggu_verifikasi", label: "Perlu Cek" },
                    { id: "menunggu_pembayaran", label: "Belum Bayar" },
                    { id: "ditolak", label: "Ditolak" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPayStatus(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        payStatus === f.id
                          ? "bg-brand-950 text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Siswa</th>
                      <th className="px-4 py-3">Kelas LMS</th>
                      <th className="px-4 py-3">Metode &amp; Pengirim</th>
                      <th className="px-4 py-3 text-right">Nominal</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Verifikator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                          Tidak ada transaksi pembayaran pada filter atau periode ini.
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-mono font-bold text-slate-900">
                              {p.invoiceCode}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatShortDateId(p.createdAt)}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{p.studentName}</p>
                            <p className="text-[11px] text-slate-500">{p.studentEmail}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">{p.courseTitle}</p>
                            <p className="text-[11px] text-slate-500">{p.courseCategory}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-800">{p.paymentMethod}</p>
                            <p className="text-[11px] text-slate-500">
                              {p.senderBank || p.senderName
                                ? `${p.senderBank}${p.senderName ? ` · ${p.senderName}` : ""}`
                                : "-"}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {formatRupiah(p.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`font-semibold ${
                                p.status === "disetujui"
                                  ? "text-emerald-700"
                                  : p.status === "menunggu_verifikasi"
                                  ? "text-amber-700"
                                  : p.status === "ditolak"
                                  ? "text-red-700"
                                  : "text-slate-600"
                              }`}
                            >
                              {getPaymentStatusLabel(p.status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[11px] text-slate-600">
                            {p.reviewedBy ? (
                              <>
                                <p className="font-medium text-slate-800">{p.reviewedBy}</p>
                                <p>{formatShortDateId(p.reviewedAt)}</p>
                              </>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {filteredPayments.length > 0 && (
                    <tfoot>
                      <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                        <td colSpan={4} className="px-4 py-3 text-right text-xs uppercase">
                          Total Filter Aktif ({filteredPayments.length} invoice)
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {formatRupiah(filteredPaymentsSum)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB: LMS STUDENTS & PROGRESS */}
          {subTab === "lms" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={enrSearch}
                    onChange={(e) => setEnrSearch(e.target.value)}
                    placeholder="Cari siswa, email, kelas, sertifikat..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "Semua" },
                    { id: "aktif", label: "Aktif" },
                    { id: "menunggu_konfirmasi", label: "Menunggu" },
                    { id: "certified", label: "Bersertifikat" },
                    { id: "dibatalkan", label: "Dibatalkan" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEnrStatus(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        enrStatus === f.id
                          ? "bg-brand-950 text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                      <th className="px-4 py-3">Siswa</th>
                      <th className="px-4 py-3">Kelas Video LMS</th>
                      <th className="px-4 py-3">Progres Belajar</th>
                      <th className="px-4 py-3">Status Akses</th>
                      <th className="px-4 py-3">Sertifikat</th>
                      <th className="px-4 py-3">Tgl Daftar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEnrollments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                          Belum ada data pendaftaran siswa pada filter atau periode ini.
                        </td>
                      </tr>
                    ) : (
                      filteredEnrollments.map((e) => (
                        <tr key={e.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{e.studentName}</p>
                            <p className="text-[11px] text-slate-500">{e.studentEmail}</p>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {e.courseTitle}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <progress
                                value={e.progressPercent}
                                max={100}
                                aria-label={`Progres ${e.studentName}`}
                                className="h-2 w-24 overflow-hidden rounded-full [&::-moz-progress-bar]:bg-brand-700 [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-brand-700"
                              />
                              <span className="font-mono text-[11px] text-slate-700 tabular-nums">
                                {e.progressPercent}% ({e.completedLessons}/{e.totalLessons})
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`font-semibold ${
                                e.accessStatus === "aktif"
                                  ? "text-emerald-700"
                                  : e.accessStatus === "menunggu_konfirmasi"
                                  ? "text-amber-700"
                                  : "text-red-700"
                              }`}
                            >
                              {getEnrollmentStatusLabel(e.accessStatus)}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                            {e.certificateCode || "-"}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-slate-600">
                            {formatShortDateId(e.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUB-TAB: INQUIRIES & CONTENT */}
          {subTab === "inquiries" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Program", val: `${report.kpis.publishedPrograms}/${report.kpis.totalPrograms}` },
                  { label: "Kelas LMS", val: `${report.kpis.publishedBelajarCourses}/${report.kpis.totalBelajarCourses}` },
                  { label: "Event", val: `${report.kpis.publishedEvents}/${report.kpis.totalEvents}` },
                  { label: "Dokumentasi", val: report.kpis.totalDocumentation },
                  { label: "Mentor", val: report.kpis.totalMentors },
                  { label: "FAQ", val: report.kpis.totalFaqs },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-xl border border-slate-200 bg-white p-4 text-center"
                  >
                    <p className="text-[11px] font-semibold text-slate-500">{c.label}</p>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {c.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900">
                    Laporan Kotak Masuk Konsultasi ({filteredInquiries.length})
                  </h2>
                  <div className="flex gap-1.5">
                    {[
                      { id: "all", label: "Semua" },
                      { id: "baru", label: `Baru (${report.kpis.newInquiries})` },
                      { id: "diproses", label: `Diproses (${report.kpis.processedInquiries})` },
                      { id: "selesai", label: `Selesai (${report.kpis.doneInquiries})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setInqStatus(f.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          inqStatus === f.id
                            ? "bg-brand-950 text-white"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                        <th className="px-4 py-3">Tanggal</th>
                        <th className="px-4 py-3">Pengirim</th>
                        <th className="px-4 py-3">Minat &amp; Format</th>
                        <th className="px-4 py-3">Pesan</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredInquiries.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                            Belum ada pesan konsultasi pada filter atau periode ini.
                          </td>
                        </tr>
                      ) : (
                        filteredInquiries.map((q) => (
                          <tr key={q.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 text-[11px] text-slate-600 whitespace-nowrap">
                              {formatShortDateId(q.createdAt)}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{q.fullName}</p>
                              <p className="text-[11px] text-slate-500">
                                {q.email}
                                {q.phone ? ` · ${q.phone}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-800">{q.interest}</p>
                              <p className="text-[11px] text-slate-500">{q.format}</p>
                            </td>
                            <td className="max-w-xs px-4 py-3 text-slate-600">
                              <p className="line-clamp-2">{q.message}</p>
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-800">
                              {getInquiryStatusLabel(q.status)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
