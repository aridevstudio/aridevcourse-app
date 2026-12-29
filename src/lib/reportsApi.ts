import {
  Timestamp,
  collection,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";
import { db, toIsoString } from "./firebaseDb";

export interface ReportDateFilter {
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string; // YYYY-MM-DD
}

export interface ReportPaymentRow {
  id: string;
  invoiceCode: string;
  createdAt: string;
  transferDate: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  courseId: string;
  courseTitle: string;
  courseCategory: string;
  paymentMethod: string;
  senderName: string;
  senderBank: string;
  amount: number;
  hasProof: boolean;
  status: string;
  rejectionReason: string;
  reviewedBy: string;
  reviewedAt: string;
  notes: string;
}

export interface ReportCourseFinanceRow {
  courseId: string;
  title: string;
  category: string;
  level: string;
  price: number;
  isPublished: boolean;
  enrolledCount: number;
  activeCount: number;
  certificateCount: number;
  paidCount: number;
  pendingCount: number;
  rejectedCount: number;
  revenueApproved: number;
  revenuePending: number;
}

export interface ReportMonthlyRow {
  monthKey: string; // YYYY-MM
  label: string; // Jan 2026
  paidCount: number;
  revenueApproved: number;
  pendingAmount: number;
  unpaidAmount: number;
  rejectedAmount: number;
  newStudents: number;
  newEnrollments: number;
}

export interface ReportMethodRow {
  method: string;
  txCount: number;
  paidCount: number;
  revenueApproved: number;
  pendingAmount: number;
}

export interface ReportEnrollmentRow {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  authProvider: string;
  studentActive: boolean;
  courseId: string;
  courseTitle: string;
  priceSnapshot: number;
  accessStatus: string;
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  certificateCode: string;
  completedAt: string;
  createdAt: string;
}

export interface ReportInquiryRow {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  interest: string;
  format: string;
  message: string;
  status: string;
  adminNotes: string;
  createdAt: string;
}

export interface ReportCatalogRow {
  type: "Program & Kursus" | "Event & Seminar" | "Kelas Video LMS";
  title: string;
  category: string;
  levelOrStatus: string;
  price: number | null;
  isPublished: boolean;
  meta: string;
}

export interface ReportSummaryKpis {
  totalRevenueApproved: number;
  paidCount: number;
  pendingVerificationAmount: number;
  pendingVerificationCount: number;
  unpaidAmount: number;
  unpaidCount: number;
  rejectedAmount: number;
  rejectedCount: number;
  totalInvoices: number;
  averageOrderValue: number;
  conversionRate: number;
  totalStudents: number;
  activeStudents: number;
  newStudentsInRange: number;
  totalEnrollments: number;
  activeEnrollments: number;
  certificatesIssued: number;
  totalInquiries: number;
  newInquiries: number;
  processedInquiries: number;
  doneInquiries: number;
  totalPrograms: number;
  publishedPrograms: number;
  totalEvents: number;
  publishedEvents: number;
  totalBelajarCourses: number;
  publishedBelajarCourses: number;
  totalDocumentation: number;
  totalMentors: number;
  totalFaqs: number;
}

export interface AdminReportSnapshot {
  generatedAt: string;
  filter: ReportDateFilter;
  kpis: ReportSummaryKpis;
  payments: ReportPaymentRow[];
  courseFinance: ReportCourseFinanceRow[];
  monthlyFinance: ReportMonthlyRow[];
  methodFinance: ReportMethodRow[];
  enrollments: ReportEnrollmentRow[];
  inquiries: ReportInquiryRow[];
  catalog: ReportCatalogRow[];
}

const MONTH_NAMES_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  const idx = Number(m) - 1;
  if (!y || idx < 0 || idx > 11) return monthKey;
  return `${MONTH_NAMES_ID[idx]} ${y}`;
}

function getMonthKey(iso: string): string {
  if (iso && iso.length >= 7 && /^\d{4}-\d{2}/.test(iso)) {
    return iso.slice(0, 7);
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function toDateStr(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

function formatDateId(iso: string): string {
  if (!iso) return "-";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function matchesDateFilter(iso: string, filter: ReportDateFilter): boolean {
  if (!filter.dateFrom && !filter.dateTo) return true;
  const ds = toDateStr(iso);
  if (!ds) return false;
  if (filter.dateFrom && ds < filter.dateFrom) return false;
  if (filter.dateTo && ds > filter.dateTo) return false;
  return true;
}

export function getPaymentStatusLabel(status: string): string {
  if (status === "disetujui") return "Disetujui (Lunas)";
  if (status === "menunggu_verifikasi") return "Menunggu Verifikasi";
  if (status === "ditolak") return "Ditolak";
  return "Belum Bayar";
}

export function getEnrollmentStatusLabel(status: string): string {
  if (status === "aktif") return "Aktif";
  if (status === "menunggu_konfirmasi") return "Menunggu Konfirmasi";
  return "Dibatalkan";
}

export function getInquiryStatusLabel(status: string): string {
  if (status === "diproses") return "Diproses";
  if (status === "selesai") return "Selesai";
  return "Baru";
}

function normalizeTsIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  return toIsoString(val);
}

async function fetchAllPaginated(colName: string): Promise<QueryDocumentSnapshot<DocumentData>[]> {
  const rows: QueryDocumentSnapshot<DocumentData>[] = [];
  const pageSize = 400;
  let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;

  while (true) {
    const q: Query<DocumentData> = lastDoc
      ? query(collection(db, colName), orderBy(documentId()), startAfter(lastDoc), limit(pageSize))
      : query(collection(db, colName), orderBy(documentId()), limit(pageSize));
    const snap: QuerySnapshot<DocumentData> = await getDocs(q);
    if (snap.empty) break;
    rows.push(...snap.docs);
    if (snap.size < pageSize) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }
  return rows;
}

export async function fetchAdminReportData(
  filter: ReportDateFilter = {}
): Promise<AdminReportSnapshot> {
  const [
    paymentDocs,
    studentDocs,
    belajarCourseDocs,
    enrollmentDocs,
    lessonDocs,
    progressDocs,
    inquiryDocs,
    programDocs,
    eventDocs,
    docDocs,
    mentorDocs,
    faqDocs,
  ] = await Promise.all([
    fetchAllPaginated("belajar_payments"),
    fetchAllPaginated("belajar_students"),
    fetchAllPaginated("belajar_courses"),
    fetchAllPaginated("belajar_enrollments"),
    fetchAllPaginated("belajar_lessons"),
    fetchAllPaginated("belajar_progress"),
    fetchAllPaginated("inquiries"),
    fetchAllPaginated("courses"),
    fetchAllPaginated("events"),
    fetchAllPaginated("documentation"),
    fetchAllPaginated("mentors"),
    fetchAllPaginated("faqs"),
  ]);

  const studentMap = new Map<string, Record<string, unknown>>();
  for (const d of studentDocs) {
    studentMap.set(d.id, d.data() as Record<string, unknown>);
  }

  const belajarCourseMap = new Map<string, Record<string, unknown>>();
  for (const d of belajarCourseDocs) {
    belajarCourseMap.set(d.id, d.data() as Record<string, unknown>);
  }

  const lessonCountByCourse = new Map<string, number>();
  for (const d of lessonDocs) {
    const cid = String(d.data()?.courseId ?? "");
    if (!cid) continue;
    lessonCountByCourse.set(cid, (lessonCountByCourse.get(cid) ?? 0) + 1);
  }

  const completedByEnrollment = new Map<string, number>();
  for (const d of progressDocs) {
    const p = d.data();
    if (!p?.isCompleted) continue;
    const key = `${String(p.studentId ?? "")}__${String(p.courseId ?? "")}`;
    completedByEnrollment.set(key, (completedByEnrollment.get(key) ?? 0) + 1);
  }

  // Payments joined & filtered
  const allPayments: ReportPaymentRow[] = paymentDocs.map((d) => {
    const p = d.data() as Record<string, unknown>;
    const sid = String(p.studentId ?? "");
    const cid = String(p.courseId ?? "");
    const st = studentMap.get(sid) ?? {};
    const cr = belajarCourseMap.get(cid) ?? {};
    return {
      id: d.id,
      invoiceCode: String(p.invoiceCode ?? d.id),
      createdAt: normalizeTsIso(p.createdAt),
      transferDate: String(p.transferDate ?? ""),
      studentId: sid,
      studentName: String(st.fullName ?? "Siswa"),
      studentEmail: String(st.email ?? ""),
      studentPhone: String(st.phone ?? ""),
      courseId: cid,
      courseTitle: String(cr.title ?? "Kelas Video"),
      courseCategory: String(cr.category ?? "-"),
      paymentMethod: String(p.paymentMethod ?? "Transfer Bank") || "Transfer Bank",
      senderName: String(p.senderName ?? ""),
      senderBank: String(p.senderBank ?? ""),
      amount: Number(p.amount ?? 0),
      hasProof: Boolean(p.hasProof),
      status: String(p.status ?? "menunggu_pembayaran"),
      rejectionReason: String(p.rejectionReason ?? ""),
      reviewedBy: String(p.reviewedBy ?? ""),
      reviewedAt: String(p.reviewedAt ?? ""),
      notes: String(p.notes ?? ""),
    };
  });

  const payments = allPayments
    .filter((p) => matchesDateFilter(p.createdAt, filter))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Enrollments joined & filtered
  const allEnrollments: ReportEnrollmentRow[] = enrollmentDocs.map((d) => {
    const e = d.data() as Record<string, unknown>;
    const sid = String(e.studentId ?? "");
    const cid = String(e.courseId ?? "");
    const st = studentMap.get(sid) ?? {};
    const cr = belajarCourseMap.get(cid) ?? {};
    const totalLessons = lessonCountByCourse.get(cid) ?? 0;
    const completedLessons = Math.min(
      totalLessons || Number.MAX_SAFE_INTEGER,
      completedByEnrollment.get(`${sid}__${cid}`) ?? 0
    );
    const progressPercent =
      totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;

    return {
      id: d.id,
      studentId: sid,
      studentName: String(st.fullName ?? "Siswa"),
      studentEmail: String(st.email ?? ""),
      studentPhone: String(st.phone ?? ""),
      authProvider: String(st.authProvider ?? "google"),
      studentActive: st.isActive !== false,
      courseId: cid,
      courseTitle: String(cr.title ?? "Kelas Video"),
      priceSnapshot: Number(e.priceSnapshot ?? 0),
      accessStatus: String(e.accessStatus ?? "aktif"),
      completedLessons,
      totalLessons,
      progressPercent,
      certificateCode: String(e.certificateCode ?? ""),
      completedAt: String(e.completedAt ?? ""),
      createdAt: normalizeTsIso(e.createdAt),
    };
  });

  const enrollments = allEnrollments
    .filter((e) => matchesDateFilter(e.createdAt, filter))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Inquiries filtered
  const inquiries: ReportInquiryRow[] = inquiryDocs
    .map((d) => {
      const q = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        fullName: String(q.fullName ?? ""),
        email: String(q.email ?? ""),
        phone: String(q.phone ?? ""),
        interest: String(q.interest ?? ""),
        format: String(q.format ?? ""),
        message: String(q.message ?? ""),
        status: String(q.status ?? "baru"),
        adminNotes: String(q.adminNotes ?? ""),
        createdAt: normalizeTsIso(q.createdAt),
      };
    })
    .filter((q) => matchesDateFilter(q.createdAt, filter))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Finance KPIs
  let totalRevenueApproved = 0;
  let paidCount = 0;
  let pendingVerificationAmount = 0;
  let pendingVerificationCount = 0;
  let unpaidAmount = 0;
  let unpaidCount = 0;
  let rejectedAmount = 0;
  let rejectedCount = 0;

  for (const p of payments) {
    if (p.status === "disetujui") {
      totalRevenueApproved += p.amount;
      paidCount++;
    } else if (p.status === "menunggu_verifikasi") {
      pendingVerificationAmount += p.amount;
      pendingVerificationCount++;
    } else if (p.status === "ditolak") {
      rejectedAmount += p.amount;
      rejectedCount++;
    } else {
      unpaidAmount += p.amount;
      unpaidCount++;
    }
  }

  const totalInvoices = payments.length;
  const averageOrderValue = paidCount > 0 ? Math.round(totalRevenueApproved / paidCount) : 0;
  const conversionRate =
    totalInvoices > 0 ? Number(((paidCount / totalInvoices) * 100).toFixed(1)) : 0;

  // Students KPIs
  const totalStudents = studentDocs.length;
  const activeStudents = studentDocs.filter((d) => d.data()?.isActive !== false).length;
  const newStudentsInRange = studentDocs.filter((d) =>
    matchesDateFilter(normalizeTsIso(d.data()?.createdAt), filter)
  ).length;

  // Course Finance breakdown
  const courseFinanceMap = new Map<string, ReportCourseFinanceRow>();
  for (const d of belajarCourseDocs) {
    const c = d.data() as Record<string, unknown>;
    courseFinanceMap.set(d.id, {
      courseId: d.id,
      title: String(c.title ?? "Kelas Video"),
      category: String(c.category ?? "-"),
      level: String(c.level ?? "-"),
      price: Number(c.price ?? 0),
      isPublished: Boolean(c.isPublished),
      enrolledCount: 0,
      activeCount: 0,
      certificateCount: 0,
      paidCount: 0,
      pendingCount: 0,
      rejectedCount: 0,
      revenueApproved: 0,
      revenuePending: 0,
    });
  }

  for (const e of enrollments) {
    const row = courseFinanceMap.get(e.courseId);
    if (!row) continue;
    row.enrolledCount++;
    if (e.accessStatus === "aktif") row.activeCount++;
    if (e.certificateCode) row.certificateCount++;
  }

  for (const p of payments) {
    const row = courseFinanceMap.get(p.courseId);
    if (!row) continue;
    if (p.status === "disetujui") {
      row.paidCount++;
      row.revenueApproved += p.amount;
    } else if (p.status === "menunggu_verifikasi") {
      row.pendingCount++;
      row.revenuePending += p.amount;
    } else if (p.status === "ditolak") {
      row.rejectedCount++;
    }
  }

  const courseFinance = Array.from(courseFinanceMap.values()).sort(
    (a, b) => b.revenueApproved - a.revenueApproved || b.enrolledCount - a.enrolledCount
  );

  // Method breakdown
  const methodMap = new Map<string, ReportMethodRow>();
  for (const p of payments) {
    const key = p.paymentMethod || "Transfer Bank";
    const cur = methodMap.get(key) ?? {
      method: key,
      txCount: 0,
      paidCount: 0,
      revenueApproved: 0,
      pendingAmount: 0,
    };
    cur.txCount++;
    if (p.status === "disetujui") {
      cur.paidCount++;
      cur.revenueApproved += p.amount;
    } else if (p.status === "menunggu_verifikasi") {
      cur.pendingAmount += p.amount;
    }
    methodMap.set(key, cur);
  }
  const methodFinance = Array.from(methodMap.values()).sort(
    (a, b) => b.revenueApproved - a.revenueApproved || b.txCount - a.txCount
  );

  // Monthly breakdown
  const monthlyMap = new Map<string, ReportMonthlyRow>();
  const ensureMonth = (key: string): ReportMonthlyRow => {
    let row = monthlyMap.get(key);
    if (!row) {
      row = {
        monthKey: key,
        label: formatMonthLabel(key),
        paidCount: 0,
        revenueApproved: 0,
        pendingAmount: 0,
        unpaidAmount: 0,
        rejectedAmount: 0,
        newStudents: 0,
        newEnrollments: 0,
      };
      monthlyMap.set(key, row);
    }
    return row;
  };

  for (const p of payments) {
    const row = ensureMonth(getMonthKey(p.createdAt));
    if (p.status === "disetujui") {
      row.paidCount++;
      row.revenueApproved += p.amount;
    } else if (p.status === "menunggu_verifikasi") {
      row.pendingAmount += p.amount;
    } else if (p.status === "ditolak") {
      row.rejectedAmount += p.amount;
    } else {
      row.unpaidAmount += p.amount;
    }
  }

  for (const d of studentDocs) {
    const iso = normalizeTsIso(d.data()?.createdAt);
    if (matchesDateFilter(iso, filter)) {
      ensureMonth(getMonthKey(iso)).newStudents++;
    }
  }

  for (const e of enrollments) {
    ensureMonth(getMonthKey(e.createdAt)).newEnrollments++;
  }

  const monthlyFinance = Array.from(monthlyMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  // Catalog snapshot
  const catalog: ReportCatalogRow[] = [];
  for (const d of programDocs) {
    const c = d.data() as Record<string, unknown>;
    catalog.push({
      type: "Program & Kursus",
      title: String(c.title ?? ""),
      category: String(c.category ?? "-"),
      levelOrStatus: String(c.levelLabelId ?? c.level ?? "-"),
      price: typeof c.price === "number" ? c.price : null,
      isPublished: Boolean(c.isPublished),
      meta: String(c.duration ?? "-"),
    });
  }
  for (const d of belajarCourseDocs) {
    const c = d.data() as Record<string, unknown>;
    catalog.push({
      type: "Kelas Video LMS",
      title: String(c.title ?? ""),
      category: String(c.category ?? "-"),
      levelOrStatus: String(c.level ?? "-"),
      price: Number(c.price ?? 0),
      isPublished: Boolean(c.isPublished),
      meta: String(c.totalDurationLabel ?? "-"),
    });
  }
  for (const d of eventDocs) {
    const e = d.data() as Record<string, unknown>;
    catalog.push({
      type: "Event & Seminar",
      title: String(e.title ?? ""),
      category: String(e.category ?? "-"),
      levelOrStatus: String(e.status ?? "-"),
      price: typeof e.ticketPrice === "number" ? e.ticketPrice : null,
      isPublished: Boolean(e.isPublished),
      meta: String(e.eventDate ?? "-"),
    });
  }

  const kpis: ReportSummaryKpis = {
    totalRevenueApproved,
    paidCount,
    pendingVerificationAmount,
    pendingVerificationCount,
    unpaidAmount,
    unpaidCount,
    rejectedAmount,
    rejectedCount,
    totalInvoices,
    averageOrderValue,
    conversionRate,
    totalStudents,
    activeStudents,
    newStudentsInRange,
    totalEnrollments: enrollments.length,
    activeEnrollments: enrollments.filter((e) => e.accessStatus === "aktif").length,
    certificatesIssued: enrollments.filter((e) => Boolean(e.certificateCode)).length,
    totalInquiries: inquiries.length,
    newInquiries: inquiries.filter((q) => q.status === "baru").length,
    processedInquiries: inquiries.filter((q) => q.status === "diproses").length,
    doneInquiries: inquiries.filter((q) => q.status === "selesai").length,
    totalPrograms: programDocs.length,
    publishedPrograms: programDocs.filter((d) => Boolean(d.data()?.isPublished)).length,
    totalEvents: eventDocs.length,
    publishedEvents: eventDocs.filter((d) => Boolean(d.data()?.isPublished)).length,
    totalBelajarCourses: belajarCourseDocs.length,
    publishedBelajarCourses: belajarCourseDocs.filter((d) => Boolean(d.data()?.isPublished)).length,
    totalDocumentation: docDocs.length,
    totalMentors: mentorDocs.length,
    totalFaqs: faqDocs.length,
  };

  return {
    generatedAt: new Date().toISOString(),
    filter,
    kpis,
    payments,
    courseFinance,
    monthlyFinance,
    methodFinance,
    enrollments,
    inquiries,
    catalog,
  };
}

// Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
function safeCellText(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

function autoFitColumns(rows: (string | number)[][], minWidth = 12, maxWidth = 48) {
  const colCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
  const cols = [];
  for (let c = 0; c < colCount; c++) {
    let maxLen = minWidth;
    for (const r of rows) {
      const val = r[c];
      const len = val === undefined || val === null ? 0 : String(val).length + 2;
      if (len > maxLen) maxLen = len;
    }
    cols.push({ wch: Math.min(maxWidth, maxLen) });
  }
  return cols;
}

function applyColumnFormat(
  ws: Record<string, unknown>,
  colIndices: number[],
  rowStart: number,
  rowEnd: number,
  numFmt: string,
  encodeCell: (cell: { r: number; c: number }) => string
) {
  for (let r = rowStart; r <= rowEnd; r++) {
    for (const c of colIndices) {
      const addr = encodeCell({ r, c });
      const cell = ws[addr] as { t?: string; z?: string } | undefined;
      if (cell && cell.t === "n") {
        cell.z = numFmt;
      }
    }
  }
}

export async function exportAdminReportToExcel(
  snapshot: AdminReportSnapshot,
  scope: "all" | "finance" | "lms" | "inquiries" = "all"
): Promise<string> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const rpFmt = '"Rp "#,##0';
  const pctFmt = '0.0"%"';

  const periodLabel =
    snapshot.filter.dateFrom || snapshot.filter.dateTo
      ? `${snapshot.filter.dateFrom || "Awal"} s.d. ${snapshot.filter.dateTo || "Sekarang"}`
      : "Semua Waktu";
  const generatedLabel = new Date(snapshot.generatedAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // 1. Ringkasan
  if (scope === "all") {
    const summaryRows: (string | number)[][] = [
      ["LAPORAN LENGKAP & KEUANGAN - PT ARIDEV STUDIO CREATIVE", ""],
      ["Periode Laporan", periodLabel],
      ["Waktu Cetak", generatedLabel],
      ["Sumber Data", "Firebase Firestore"],
      [],
      ["RINGKASAN KEUANGAN", "NILAI"],
      ["Pendapatan Disetujui (Lunas)", snapshot.kpis.totalRevenueApproved],
      ["Jumlah Transaksi Lunas", snapshot.kpis.paidCount],
      ["Nominal Menunggu Verifikasi", snapshot.kpis.pendingVerificationAmount],
      ["Jumlah Invoice Menunggu Verifikasi", snapshot.kpis.pendingVerificationCount],
      ["Nominal Belum Dibayar", snapshot.kpis.unpaidAmount],
      ["Jumlah Invoice Belum Dibayar", snapshot.kpis.unpaidCount],
      ["Nominal Ditolak", snapshot.kpis.rejectedAmount],
      ["Jumlah Transaksi Ditolak", snapshot.kpis.rejectedCount],
      ["Total Invoice", snapshot.kpis.totalInvoices],
      ["Rata-rata Nilai Transaksi (Lunas)", snapshot.kpis.averageOrderValue],
      ["Rasio Konversi Pembayaran", snapshot.kpis.conversionRate],
      [],
      ["RINGKASAN SISWA & LMS", "NILAI"],
      ["Total Siswa Terdaftar", snapshot.kpis.totalStudents],
      ["Siswa Akun Aktif", snapshot.kpis.activeStudents],
      ["Siswa Baru pada Periode", snapshot.kpis.newStudentsInRange],
      ["Total Pendaftaran Kelas", snapshot.kpis.totalEnrollments],
      ["Pendaftaran Aktif", snapshot.kpis.activeEnrollments],
      ["Sertifikat Diterbitkan", snapshot.kpis.certificatesIssued],
      [],
      ["RINGKASAN KOTAK MASUK & KONTEN", "NILAI"],
      ["Total Pesan Konsultasi", snapshot.kpis.totalInquiries],
      ["Pesan Baru", snapshot.kpis.newInquiries],
      ["Pesan Diproses", snapshot.kpis.processedInquiries],
      ["Pesan Selesai", snapshot.kpis.doneInquiries],
      ["Program & Kursus (Terbit / Total)", `${snapshot.kpis.publishedPrograms} / ${snapshot.kpis.totalPrograms}`],
      ["Kelas Video LMS (Terbit / Total)", `${snapshot.kpis.publishedBelajarCourses} / ${snapshot.kpis.totalBelajarCourses}`],
      ["Event & Seminar (Terbit / Total)", `${snapshot.kpis.publishedEvents} / ${snapshot.kpis.totalEvents}`],
      ["Dokumentasi Galeri", snapshot.kpis.totalDocumentation],
      ["Mentor", snapshot.kpis.totalMentors],
      ["FAQ Beranda", snapshot.kpis.totalFaqs],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary["!cols"] = [{ wch: 40 }, { wch: 28 }];
    for (const r of [6, 8, 10, 12, 15]) {
      const addr = XLSX.utils.encode_cell({ r, c: 1 });
      if (wsSummary[addr] && wsSummary[addr].t === "n") wsSummary[addr].z = rpFmt;
    }
    const convAddr = XLSX.utils.encode_cell({ r: 16, c: 1 });
    if (wsSummary[convAddr] && wsSummary[convAddr].t === "n") wsSummary[convAddr].z = pctFmt;
    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");
  }

  // 2. Transaksi Keuangan
  if (scope === "all" || scope === "finance") {
    const header = [
      "No. Invoice",
      "Tanggal Invoice",
      "Nama Siswa",
      "Email Siswa",
      "WhatsApp",
      "Kelas Video LMS",
      "Kategori",
      "Metode Pembayaran",
      "Bank Pengirim",
      "Nama Pengirim",
      "Tgl Transfer",
      "Nominal (Rp)",
      "Status",
      "Bukti",
      "Diverifikasi Oleh",
      "Tgl Verifikasi",
      "Alasan Tolak",
      "Catatan",
    ];
    const body: (string | number)[][] = snapshot.payments.map((p) => [
      safeCellText(p.invoiceCode),
      formatDateId(p.createdAt),
      safeCellText(p.studentName),
      safeCellText(p.studentEmail),
      safeCellText(p.studentPhone),
      safeCellText(p.courseTitle),
      safeCellText(p.courseCategory),
      safeCellText(p.paymentMethod),
      safeCellText(p.senderBank),
      safeCellText(p.senderName),
      safeCellText(p.transferDate),
      p.amount,
      getPaymentStatusLabel(p.status),
      p.hasProof ? "Ada" : "Tidak ada",
      safeCellText(p.reviewedBy),
      p.reviewedAt ? formatDateId(p.reviewedAt) : "",
      safeCellText(p.rejectionReason),
      safeCellText(p.notes),
    ]);
    const totalAll = snapshot.payments.reduce((s, p) => s + p.amount, 0);
    const totalApproved = snapshot.payments
      .filter((p) => p.status === "disetujui")
      .reduce((s, p) => s + p.amount, 0);
    const rows: (string | number)[][] = [
      header,
      ...body,
      ["", "", "", "", "", "", "", "", "", "", "TOTAL SEMUA", totalAll, "", "", "", "", "", ""],
      ["", "", "", "", "", "", "", "", "", "", "TOTAL LUNAS", totalApproved, "", "", "", "", "", ""],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = autoFitColumns(rows, 12, 36);
    ws["!autofilter"] = { ref: `A1:R${Math.max(1, body.length + 1)}` };
    applyColumnFormat(ws, [11], 1, rows.length - 1, rpFmt, XLSX.utils.encode_cell);
    XLSX.utils.book_append_sheet(wb, ws, "Transaksi Keuangan");
  }

  // 3. Pendapatan per Kelas
  if (scope === "all" || scope === "finance") {
    const header = [
      "Kelas Video LMS",
      "Kategori",
      "Level",
      "Harga Katalog (Rp)",
      "Status Terbit",
      "Total Daftar",
      "Akses Aktif",
      "Sertifikat",
      "Tx Lunas",
      "Tx Menunggu",
      "Tx Ditolak",
      "Pendapatan Lunas (Rp)",
      "Potensi Pending (Rp)",
    ];
    const body: (string | number)[][] = snapshot.courseFinance.map((c) => [
      safeCellText(c.title),
      safeCellText(c.category),
      safeCellText(c.level),
      c.price,
      c.isPublished ? "Terbit" : "Draft",
      c.enrolledCount,
      c.activeCount,
      c.certificateCount,
      c.paidCount,
      c.pendingCount,
      c.rejectedCount,
      c.revenueApproved,
      c.revenuePending,
    ]);
    const totalRow: (string | number)[] = [
      "TOTAL",
      "",
      "",
      "",
      "",
      snapshot.courseFinance.reduce((s, c) => s + c.enrolledCount, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.activeCount, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.certificateCount, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.paidCount, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.pendingCount, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.rejectedCount, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.revenueApproved, 0),
      snapshot.courseFinance.reduce((s, c) => s + c.revenuePending, 0),
    ];
    const rows = [header, ...body, totalRow];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = autoFitColumns(rows, 12, 38);
    ws["!autofilter"] = { ref: `A1:M${Math.max(1, body.length + 1)}` };
    applyColumnFormat(ws, [3, 11, 12], 1, rows.length - 1, rpFmt, XLSX.utils.encode_cell);
    XLSX.utils.book_append_sheet(wb, ws, "Pendapatan per Kelas");

    // 4. Rekap Bulanan
    const mHeader = [
      "Bulan",
      "Transaksi Lunas",
      "Pendapatan Lunas (Rp)",
      "Menunggu Verifikasi (Rp)",
      "Belum Dibayar (Rp)",
      "Ditolak (Rp)",
      "Siswa Baru",
      "Pendaftaran Baru",
    ];
    const mBody: (string | number)[][] = snapshot.monthlyFinance.map((m) => [
      m.label,
      m.paidCount,
      m.revenueApproved,
      m.pendingAmount,
      m.unpaidAmount,
      m.rejectedAmount,
      m.newStudents,
      m.newEnrollments,
    ]);
    const mTotal: (string | number)[] = [
      "TOTAL",
      snapshot.monthlyFinance.reduce((s, m) => s + m.paidCount, 0),
      snapshot.monthlyFinance.reduce((s, m) => s + m.revenueApproved, 0),
      snapshot.monthlyFinance.reduce((s, m) => s + m.pendingAmount, 0),
      snapshot.monthlyFinance.reduce((s, m) => s + m.unpaidAmount, 0),
      snapshot.monthlyFinance.reduce((s, m) => s + m.rejectedAmount, 0),
      snapshot.monthlyFinance.reduce((s, m) => s + m.newStudents, 0),
      snapshot.monthlyFinance.reduce((s, m) => s + m.newEnrollments, 0),
    ];
    const mRows = [mHeader, ...mBody, mTotal];
    const wsM = XLSX.utils.aoa_to_sheet(mRows);
    wsM["!cols"] = autoFitColumns(mRows, 14, 28);
    applyColumnFormat(wsM, [2, 3, 4, 5], 1, mRows.length - 1, rpFmt, XLSX.utils.encode_cell);
    XLSX.utils.book_append_sheet(wb, wsM, "Rekap Bulanan");
  }

  // 5. Siswa & Progres
  if (scope === "all" || scope === "lms") {
    const header = [
      "Nama Siswa",
      "Email",
      "WhatsApp",
      "Login",
      "Status Akun",
      "Kelas Video LMS",
      "Harga Saat Daftar (Rp)",
      "Status Akses",
      "Materi Selesai",
      "Total Materi",
      "Progres (%)",
      "Kode Sertifikat",
      "Tanggal Lulus",
      "Tanggal Daftar",
    ];
    const body: (string | number)[][] = snapshot.enrollments.map((e) => [
      safeCellText(e.studentName),
      safeCellText(e.studentEmail),
      safeCellText(e.studentPhone),
      e.authProvider === "google" ? "Google SSO" : e.authProvider,
      e.studentActive ? "Aktif" : "Nonaktif",
      safeCellText(e.courseTitle),
      e.priceSnapshot,
      getEnrollmentStatusLabel(e.accessStatus),
      e.completedLessons,
      e.totalLessons,
      e.progressPercent,
      safeCellText(e.certificateCode),
      e.completedAt ? formatDateId(e.completedAt) : "",
      formatDateId(e.createdAt),
    ]);
    const rows = [header, ...body];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = autoFitColumns(rows, 12, 36);
    ws["!autofilter"] = { ref: `A1:N${Math.max(1, body.length + 1)}` };
    applyColumnFormat(ws, [6], 1, rows.length - 1, rpFmt, XLSX.utils.encode_cell);
    applyColumnFormat(ws, [10], 1, rows.length - 1, pctFmt, XLSX.utils.encode_cell);
    XLSX.utils.book_append_sheet(wb, ws, "Siswa & Progres");
  }

  // 6. Kotak Masuk & 7. Katalog Konten
  if (scope === "all" || scope === "inquiries") {
    const inqHeader = [
      "Tanggal",
      "Nama Lengkap",
      "Email",
      "WhatsApp",
      "Minat Program",
      "Format",
      "Status",
      "Pesan",
      "Catatan Admin",
    ];
    const inqBody: (string | number)[][] = snapshot.inquiries.map((q) => [
      formatDateId(q.createdAt),
      safeCellText(q.fullName),
      safeCellText(q.email),
      safeCellText(q.phone),
      safeCellText(q.interest),
      safeCellText(q.format),
      getInquiryStatusLabel(q.status),
      safeCellText(q.message),
      safeCellText(q.adminNotes),
    ]);
    const inqRows = [inqHeader, ...inqBody];
    const wsInq = XLSX.utils.aoa_to_sheet(inqRows);
    wsInq["!cols"] = autoFitColumns(inqRows, 14, 46);
    wsInq["!autofilter"] = { ref: `A1:I${Math.max(1, inqBody.length + 1)}` };
    XLSX.utils.book_append_sheet(wb, wsInq, "Kotak Masuk");

    if (scope === "all") {
      const catHeader = [
        "Jenis",
        "Judul",
        "Kategori",
        "Level / Status",
        "Harga (Rp)",
        "Status Terbit",
        "Durasi / Tanggal",
      ];
      const catBody: (string | number)[][] = snapshot.catalog.map((c) => [
        c.type,
        safeCellText(c.title),
        safeCellText(c.category),
        safeCellText(c.levelOrStatus),
        c.price !== null ? c.price : "-",
        c.isPublished ? "Terbit" : "Draft",
        safeCellText(c.meta),
      ]);
      const catRows = [catHeader, ...catBody];
      const wsCat = XLSX.utils.aoa_to_sheet(catRows);
      wsCat["!cols"] = autoFitColumns(catRows, 14, 42);
      wsCat["!autofilter"] = { ref: `A1:G${Math.max(1, catBody.length + 1)}` };
      applyColumnFormat(wsCat, [4], 1, catRows.length - 1, rpFmt, XLSX.utils.encode_cell);
      XLSX.utils.book_append_sheet(wb, wsCat, "Katalog Konten");
    }
  }

  const dateTag = new Date().toISOString().slice(0, 10);
  const scopeTag =
    scope === "all"
      ? "lengkap-keuangan"
      : scope === "finance"
      ? "keuangan"
      : scope === "lms"
      ? "siswa-progres"
      : "kotak-masuk";
  const fileName = `aridev-laporan-${scopeTag}-${dateTag}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
