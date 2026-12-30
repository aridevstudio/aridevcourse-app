import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db, toIsoString } from "./firebaseDb";

export type CertificateElementKey =
  | "issuerName"
  | "headingText"
  | "certNumber"
  | "subtitleText"
  | "studentName"
  | "bodyPrefix"
  | "courseTitle"
  | "issueDate"
  | "signatureImage"
  | "signerName"
  | "signerTitle";

export type CertificateAlign = "left" | "center" | "right";
export type CertificateFontFamily = "sans" | "serif" | "mono";
export type CertificateResetPolicy = "monthly" | "yearly" | "never";
export type CertificateDateMode = "completion" | "custom";
export type CertificateDateFormat = "id_full" | "id_month_year" | "roman";

export interface CertificateElementStyle {
  x: number; // 0..100 (% width)
  y: number; // 0..100 (% height)
  fontSize: number; // relative to 1600px base width
  color: string;
  align: CertificateAlign;
  fontFamily: CertificateFontFamily;
  bold: boolean;
  italic: boolean;
  visible: boolean;
  maxWidthPct?: number; // for wrapping / signature box width
  heightPct?: number; // for signature box height
}

export interface CertificateTemplateConfig {
  // Assets (stored as compressed data URLs inside site_settings/certificate_template)
  blankoDataUrl: string;
  signatureDataUrl: string;
  canvasWidth: number;
  canvasHeight: number;

  // Automatic sequential numbering
  numberPattern: string;
  seqDigits: number; // 2..6
  resetPolicy: CertificateResetPolicy;
  defaultPrefixCode: string;

  // Date & month settings
  city: string;
  dateMode: CertificateDateMode;
  customIssueDate: string; // YYYY-MM-DD (used when dateMode === 'custom')
  dateFormat: CertificateDateFormat;

  // Editable text content
  issuerName: string;
  headingText: string;
  subtitleText: string;
  bodyPrefix: string;
  signerName: string;
  signerTitle: string;

  // Per-element layout & style
  elements: Record<CertificateElementKey, CertificateElementStyle>;
}

export interface CertificateRenderData {
  studentName: string;
  courseTitle: string;
  certificateCode: string;
  completedAt?: string;
}

export interface IssuedCertificateRecord {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  courseTitle: string;
  certificateCode: string;
  completedAt: string;
}

export const CERTIFICATE_ELEMENT_LABELS: Record<CertificateElementKey, string> = {
  issuerName: "Nama Lembaga",
  headingText: "Judul Sertifikat",
  certNumber: "Nomor Sertifikat",
  subtitleText: "Teks Pengantar",
  studentName: "Nama Lengkap Siswa",
  bodyPrefix: "Keterangan Kelas",
  courseTitle: "Judul Kelas LMS",
  issueDate: "Kota & Tanggal / Bulan",
  signatureImage: "Gambar Tanda Tangan",
  signerName: "Nama Penandatangan",
  signerTitle: "Jabatan Penandatangan",
};

export const CERTIFICATE_PLACEHOLDERS: { token: string; label: string }[] = [
  { token: "{SEQ}", label: "No. Urut" },
  { token: "{ROMAN_MONTH}", label: "Bulan Romawi" },
  { token: "{MONTH}", label: "Bulan 01-12" },
  { token: "{MONTH_NAME}", label: "Nama Bulan" },
  { token: "{YEAR}", label: "Tahun" },
  { token: "{COURSE_CODE}", label: "Kode Kelas" },
];

const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

const ID_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const BASE_CERT_WIDTH = 1600;
export const BASE_CERT_HEIGHT = 1131; // A4 Landscape ratio (297:210)

export function createLayoutPreset(
  preset: "full" | "dynamic_only"
): Record<CertificateElementKey, CertificateElementStyle> {
  const showStatic = preset === "full";
  return {
    issuerName: {
      x: 50,
      y: 16,
      fontSize: 22,
      color: "#1E3BE0",
      align: "center",
      fontFamily: "sans",
      bold: true,
      italic: false,
      visible: showStatic,
      maxWidthPct: 80,
    },
    headingText: {
      x: 50,
      y: 25,
      fontSize: 58,
      color: "#0f172a",
      align: "center",
      fontFamily: "serif",
      bold: true,
      italic: false,
      visible: showStatic,
      maxWidthPct: 84,
    },
    certNumber: {
      x: 50,
      y: 33,
      fontSize: 21,
      color: "#334155",
      align: "center",
      fontFamily: "mono",
      bold: true,
      italic: false,
      visible: true,
      maxWidthPct: 76,
    },
    subtitleText: {
      x: 50,
      y: 42,
      fontSize: 22,
      color: "#475569",
      align: "center",
      fontFamily: "sans",
      bold: false,
      italic: false,
      visible: showStatic,
      maxWidthPct: 72,
    },
    studentName: {
      x: 50,
      y: 51,
      fontSize: 54,
      color: "#111426",
      align: "center",
      fontFamily: "serif",
      bold: true,
      italic: false,
      visible: true,
      maxWidthPct: 80,
    },
    bodyPrefix: {
      x: 50,
      y: 59.5,
      fontSize: 21,
      color: "#475569",
      align: "center",
      fontFamily: "sans",
      bold: false,
      italic: false,
      visible: showStatic,
      maxWidthPct: 76,
    },
    courseTitle: {
      x: 50,
      y: 66.5,
      fontSize: 32,
      color: "#0f172a",
      align: "center",
      fontFamily: "sans",
      bold: true,
      italic: false,
      visible: true,
      maxWidthPct: 78,
    },
    issueDate: {
      x: 50,
      y: 74,
      fontSize: 20,
      color: "#334155",
      align: "center",
      fontFamily: "sans",
      bold: false,
      italic: false,
      visible: true,
      maxWidthPct: 60,
    },
    signatureImage: {
      x: 50,
      y: 82.5,
      fontSize: 20,
      color: "#0f172a",
      align: "center",
      fontFamily: "sans",
      bold: false,
      italic: false,
      visible: true,
      maxWidthPct: 18,
      heightPct: 11,
    },
    signerName: {
      x: 50,
      y: 89.5,
      fontSize: 22,
      color: "#0f172a",
      align: "center",
      fontFamily: "sans",
      bold: true,
      italic: false,
      visible: true,
      maxWidthPct: 40,
    },
    signerTitle: {
      x: 50,
      y: 93,
      fontSize: 17,
      color: "#475569",
      align: "center",
      fontFamily: "sans",
      bold: false,
      italic: false,
      visible: true,
      maxWidthPct: 40,
    },
  };
}

export const DEFAULT_CERTIFICATE_TEMPLATE: CertificateTemplateConfig = {
  blankoDataUrl: "",
  signatureDataUrl: "",
  canvasWidth: BASE_CERT_WIDTH,
  canvasHeight: BASE_CERT_HEIGHT,
  numberPattern: "{SEQ}/TEKUNARA-CERT/{ROMAN_MONTH}/{YEAR}",
  seqDigits: 3,
  resetPolicy: "monthly",
  defaultPrefixCode: "TEKUNARA",
  city: "Sukabumi",
  dateMode: "completion",
  customIssueDate: new Date().toISOString().slice(0, 10),
  dateFormat: "id_full",
  issuerName: "Tekunara",
  headingText: "SERTIFIKAT KELULUSAN",
  subtitleText: "Diberikan dengan bangga kepada:",
  bodyPrefix: "Atas keberhasilannya menyelesaikan seluruh materi video pada kelas:",
  signerName: "Aji Ramdani",
  signerTitle: "Direktur & Lead Mentor",
  elements: createLayoutPreset("full"),
};

function mergeTemplate(raw: unknown): CertificateTemplateConfig {
  const src =
    typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const rawEls =
    typeof src.elements === "object" && src.elements !== null
      ? (src.elements as Record<string, unknown>)
      : {};
  const defaults = createLayoutPreset("full");
  const mergedEls = { ...defaults };

  for (const key of Object.keys(defaults) as CertificateElementKey[]) {
    const incoming = rawEls[key];
    if (typeof incoming === "object" && incoming !== null) {
      mergedEls[key] = { ...defaults[key], ...(incoming as Partial<CertificateElementStyle>) };
    }
  }

  return {
    ...DEFAULT_CERTIFICATE_TEMPLATE,
    ...(src as Partial<CertificateTemplateConfig>),
    canvasWidth:
      typeof src.canvasWidth === "number" && src.canvasWidth > 200
        ? src.canvasWidth
        : BASE_CERT_WIDTH,
    canvasHeight:
      typeof src.canvasHeight === "number" && src.canvasHeight > 200
        ? src.canvasHeight
        : BASE_CERT_HEIGHT,
    seqDigits:
      typeof src.seqDigits === "number" && src.seqDigits >= 2 && src.seqDigits <= 6
        ? Math.round(src.seqDigits)
        : 3,
    elements: mergedEls,
  };
}

export async function fetchCertificateTemplate(): Promise<CertificateTemplateConfig> {
  try {
    const snap = await getDoc(doc(db, "site_settings", "certificate_template"));
    if (!snap.exists()) return DEFAULT_CERTIFICATE_TEMPLATE;
    return mergeTemplate(snap.data()?.data);
  } catch {
    return DEFAULT_CERTIFICATE_TEMPLATE;
  }
}

export async function saveCertificateTemplate(
  config: CertificateTemplateConfig
): Promise<void> {
  const serializedSize = JSON.stringify(config).length;
  if (serializedSize > 920_000) {
    throw new Error(
      `Ukuran template terlalu besar (${Math.round(
        serializedSize / 1024
      )} KB). Gunakan gambar blanko/TTD yang lebih kecil (maksimal ~900 KB total).`
    );
  }
  await setDoc(doc(db, "site_settings", "certificate_template"), {
    key: "certificate_template",
    data: config,
    updatedAt: serverTimestamp(),
  });
}

function getEffectiveDate(
  template: CertificateTemplateConfig,
  referenceIsoDate?: string
): Date {
  if (template.dateMode === "custom" && template.customIssueDate) {
    const parsed = new Date(`${template.customIssueDate}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (referenceIsoDate) {
    const parsed = new Date(referenceIsoDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function getCertificateCounterId(
  policy: CertificateResetPolicy,
  date: Date
): string {
  const yr = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  if (policy === "monthly") return `cert_${yr}_${mo}`;
  if (policy === "yearly") return `cert_${yr}`;
  return "cert_global";
}

function makeCourseAbbrev(courseTitle: string): string {
  const words = courseTitle
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "CLS";
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words
    .slice(0, 4)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function formatCertificateNumber(
  template: CertificateTemplateConfig,
  seq: number,
  courseTitle: string,
  date: Date
): string {
  const paddedSeq = String(Math.max(1, Math.floor(seq))).padStart(
    template.seqDigits || 3,
    "0"
  );
  const monthIdx = date.getMonth();
  const monthNum = String(monthIdx + 1).padStart(2, "0");
  const romanMonth = ROMAN_MONTHS[monthIdx] ?? "I";
  const monthName = ID_MONTHS[monthIdx] ?? "Januari";
  const year = String(date.getFullYear());
  const courseCode = makeCourseAbbrev(courseTitle);

  return (template.numberPattern || "{SEQ}/TEKUNARA-CERT/{ROMAN_MONTH}/{YEAR}")
    .replace(/\{SEQ\}/g, paddedSeq)
    .replace(/\{ROMAN_MONTH\}/g, romanMonth)
    .replace(/\{MONTH\}/g, monthNum)
    .replace(/\{MONTH_NAME\}/g, monthName)
    .replace(/\{YEAR\}/g, year)
    .replace(/\{COURSE_CODE\}/g, courseCode);
}

export function formatCertificateIssueDate(
  template: CertificateTemplateConfig,
  referenceIsoDate?: string
): string {
  const d = getEffectiveDate(template, referenceIsoDate);
  const day = d.getDate();
  const monthName = ID_MONTHS[d.getMonth()] ?? "Januari";
  const roman = ROMAN_MONTHS[d.getMonth()] ?? "I";
  const year = d.getFullYear();

  let datePart = `${day} ${monthName} ${year}`;
  if (template.dateFormat === "id_month_year") {
    datePart = `${monthName} ${year}`;
  } else if (template.dateFormat === "roman") {
    datePart = `${String(day).padStart(2, "0")} / ${roman} / ${year}`;
  }
  return template.city.trim() ? `${template.city.trim()}, ${datePart}` : datePart;
}

export async function fetchCurrentCounterSeq(
  policy: CertificateResetPolicy,
  refDate: Date
): Promise<{ counterId: string; lastSeq: number }> {
  const counterId = getCertificateCounterId(policy, refDate);
  const snap = await getDoc(doc(db, "certificate_counters", counterId));
  const lastSeq = snap.exists() ? Number(snap.data()?.seq ?? 0) : 0;
  return { counterId, lastSeq: Number.isFinite(lastSeq) ? lastSeq : 0 };
}

export async function setCertificateCounterNextSeq(
  policy: CertificateResetPolicy,
  nextSeqToIssue: number,
  refDate: Date
): Promise<{ counterId: string; lastSeq: number }> {
  const counterId = getCertificateCounterId(policy, refDate);
  const normalizedNext = Math.max(1, Math.floor(nextSeqToIssue));
  const lastSeq = normalizedNext - 1;
  if (lastSeq === 0) {
    // Setting next to 1 means reset stored seq to 0? Rules require seq >= 1, so handle by storing nothing or delete?
    // Even cleaner: use deleteDoc? We only keep seq >= 1, so let's delete or allow admin override!
    const ref = doc(db, "certificate_counters", counterId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const { deleteDoc } = await import("firebase/firestore");
      await deleteDoc(ref);
    }
    return { counterId, lastSeq: 0 };
  }
  await setDoc(doc(db, "certificate_counters", counterId), {
    seq: lastSeq,
    updatedAt: serverTimestamp(),
  });
  return { counterId, lastSeq };
}

export async function allocateNextCertificateCode(
  courseTitle: string,
  referenceIsoDate?: string
): Promise<string> {
  const template = await fetchCertificateTemplate();
  const effectiveDate = getEffectiveDate(template, referenceIsoDate);
  const counterId = getCertificateCounterId(template.resetPolicy, effectiveDate);
  const counterRef = doc(db, "certificate_counters", counterId);

  try {
    const nextSeq = await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const current = snap.exists() ? Number(snap.data()?.seq ?? 0) : 0;
      const allocated = current + 1;
      if (snap.exists()) {
        tx.update(counterRef, { seq: allocated, updatedAt: serverTimestamp() });
      } else {
        tx.set(counterRef, { seq: allocated, updatedAt: serverTimestamp() });
      }
      return allocated;
    });
    return formatCertificateNumber(template, nextSeq, courseTitle, effectiveDate);
  } catch {
    // Graceful fallback so student completion is never blocked
    const fallbackSeq = `${Date.now()}`.slice(-Math.max(3, template.seqDigits));
    const padded = fallbackSeq.padStart(template.seqDigits || 3, "0");
    return formatCertificateNumber(
      { ...template, seqDigits: padded.length },
      Number(fallbackSeq) || 1,
      courseTitle,
      effectiveDate
    );
  }
}

export async function fetchIssuedCertificates(): Promise<IssuedCertificateRecord[]> {
  const [enrSnap, studentSnap, courseSnap] = await Promise.all([
    getDocs(query(collection(db, "belajar_enrollments"), limit(500))),
    getDocs(query(collection(db, "belajar_students"), limit(500))),
    getDocs(query(collection(db, "belajar_courses"), limit(200))),
  ]);

  const students = new Map<string, { name: string; email: string }>();
  for (const d of studentSnap.docs) {
    students.set(d.id, {
      name: String(d.data()?.fullName ?? "Siswa"),
      email: String(d.data()?.email ?? ""),
    });
  }

  const courses = new Map<string, string>();
  for (const d of courseSnap.docs) {
    courses.set(d.id, String(d.data()?.title ?? "Kelas Video"));
  }

  return enrSnap.docs
    .filter((d) => Boolean(d.data()?.certificateCode))
    .map((d) => {
      const e = d.data() as Record<string, unknown>;
      const sid = String(e.studentId ?? "");
      const cid = String(e.courseId ?? "");
      const st = students.get(sid) ?? { name: "Siswa", email: "" };
      return {
        enrollmentId: d.id,
        studentId: sid,
        studentName: st.name,
        studentEmail: st.email,
        courseId: cid,
        courseTitle: courses.get(cid) ?? "Kelas Video",
        certificateCode: String(e.certificateCode ?? ""),
        completedAt: e.completedAt ? String(e.completedAt) : toIsoString(e.updatedAt),
      };
    })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export async function updateIssuedCertificate(
  enrollmentId: string,
  payload: { certificateCode: string; completedAt: string }
): Promise<void> {
  await updateDoc(doc(db, "belajar_enrollments", enrollmentId), {
    certificateCode: payload.certificateCode.trim().slice(0, 80),
    completedAt: payload.completedAt.trim().slice(0, 60) || new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });
}

// ---- Image Optimization Helpers ----
function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar."));
    img.src = src;
  });
}

export async function compressBlankoImage(
  file: File
): Promise<{ dataUrl: string; width: number; height: number; sizeKb: number }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Harap unggah file gambar blanko (PNG, JPG, atau WEBP).");
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  const maxW = 1600;
  const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
  const w = Math.max(400, Math.round(img.naturalWidth * scale));
  const h = Math.max(280, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  let dataUrl = canvas.toDataURL("image/jpeg", 0.84);
  if (dataUrl.length > 680_000) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.72);
  }
  if (dataUrl.length > 740_000) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.6);
  }
  return {
    dataUrl,
    width: w,
    height: h,
    sizeKb: Math.round((dataUrl.length * 0.75) / 1024),
  };
}

export async function compressSignatureImage(
  file: File
): Promise<{ dataUrl: string; sizeKb: number }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Harap unggah file gambar tanda tangan (disarankan PNG transparan).");
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  const maxW = 600;
  const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
  const w = Math.max(80, Math.round(img.naturalWidth * scale));
  const h = Math.max(40, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  // Preserve PNG transparency for signatures
  let dataUrl = canvas.toDataURL("image/png");
  if (dataUrl.length > 180_000) {
    const scale2 = 0.65;
    const c2 = document.createElement("canvas");
    c2.width = Math.max(80, Math.round(w * scale2));
    c2.height = Math.max(40, Math.round(h * scale2));
    const ctx2 = c2.getContext("2d");
    if (ctx2) {
      ctx2.drawImage(canvas, 0, 0, c2.width, c2.height);
      dataUrl = c2.toDataURL("image/png");
    }
  }
  return {
    dataUrl,
    sizeKb: Math.round((dataUrl.length * 0.75) / 1024),
  };
}

// ---- High-Resolution Canvas Renderer ----
function resolveCanvasFont(style: CertificateElementStyle, scale: number): string {
  const family =
    style.fontFamily === "serif"
      ? "Georgia, 'Times New Roman', serif"
      : style.fontFamily === "mono"
      ? "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace"
      : "'Poppins', 'Inter', system-ui, -apple-system, sans-serif";
  const weight = style.bold ? "700" : "400";
  const italic = style.italic ? "italic " : "";
  const px = Math.max(8, Math.round(style.fontSize * scale));
  return `${italic}${weight} ${px}px ${family}`;
}

function drawFallbackFrame(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Subtle Tekunara blue-tinted ivory gradient background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#ffffff");
  bg.addColorStop(1, "#eef2ff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Decorative corner accents (Biru #1E3BE0 & Sian #19C3F0)
  ctx.fillStyle = "#1E3BE0";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.16, 0);
  ctx.lineTo(0, h * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, h);
  ctx.lineTo(w * 0.84, h);
  ctx.lineTo(w, h * 0.78);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#19C3F0";
  ctx.beginPath();
  ctx.moveTo(w * 0.16, 0);
  ctx.lineTo(w * 0.2, 0);
  ctx.lineTo(0, h * 0.28);
  ctx.lineTo(0, h * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.84, h);
  ctx.lineTo(w * 0.8, h);
  ctx.lineTo(w, h * 0.72);
  ctx.lineTo(w, h * 0.78);
  ctx.closePath();
  ctx.fill();

  // Outer & inner borders
  const pad = Math.round(w * 0.032);
  ctx.strokeStyle = "#111426";
  ctx.lineWidth = Math.max(3, w * 0.004);
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  const innerPad = pad + Math.round(w * 0.01);
  ctx.strokeStyle = "#19C3F0";
  ctx.lineWidth = Math.max(1.5, w * 0.0018);
  ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);
}

function drawWrappedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const totalH = (lines.length - 1) * lineHeight;
  let curY = y - totalH / 2;
  for (const l of lines) {
    ctx.fillText(l, x, curY);
    curY += lineHeight;
  }
}

export function getElementTextValue(
  key: CertificateElementKey,
  template: CertificateTemplateConfig,
  data: CertificateRenderData
): string {
  switch (key) {
    case "issuerName":
      return template.issuerName;
    case "headingText":
      return template.headingText;
    case "certNumber":
      return data.certificateCode;
    case "subtitleText":
      return template.subtitleText;
    case "studentName":
      return data.studentName;
    case "bodyPrefix":
      return template.bodyPrefix;
    case "courseTitle":
      return data.courseTitle;
    case "issueDate":
      return formatCertificateIssueDate(template, data.completedAt);
    case "signerName":
      return template.signerName;
    case "signerTitle":
      return template.signerTitle;
    default:
      return "";
  }
}

export async function renderCertificateToCanvas(
  canvas: HTMLCanvasElement,
  template: CertificateTemplateConfig,
  data: CertificateRenderData,
  options?: {
    highlightKey?: CertificateElementKey | null;
    showCenterGuide?: boolean;
  }
): Promise<void> {
  const w = template.canvasWidth || BASE_CERT_WIDTH;
  const h = template.canvasHeight || BASE_CERT_HEIGHT;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Draw blanko background or fallback border frame
  if (template.blankoDataUrl) {
    try {
      const bgImg = await loadImage(template.blankoDataUrl);
      ctx.drawImage(bgImg, 0, 0, w, h);
    } catch {
      drawFallbackFrame(ctx, w, h);
    }
  } else {
    drawFallbackFrame(ctx, w, h);
  }

  const scale = w / BASE_CERT_WIDTH;

  if (options?.showCenterGuide) {
    ctx.save();
    ctx.strokeStyle = "rgba(5, 150, 105, 0.55)";
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.restore();
  }

  const keys = Object.keys(template.elements) as CertificateElementKey[];
  for (const key of keys) {
    const el = template.elements[key];
    if (!el.visible) continue;

    const xPx = (el.x / 100) * w;
    const yPx = (el.y / 100) * h;

    if (key === "signatureImage") {
      const boxW = ((el.maxWidthPct ?? 18) / 100) * w;
      const boxH = ((el.heightPct ?? 11) / 100) * h;
      if (template.signatureDataUrl) {
        try {
          const sigImg = await loadImage(template.signatureDataUrl);
          const ratio = sigImg.naturalWidth / Math.max(1, sigImg.naturalHeight);
          let drawW = boxW;
          let drawH = boxW / ratio;
          if (drawH > boxH) {
            drawH = boxH;
            drawW = boxH * ratio;
          }
          ctx.drawImage(sigImg, xPx - drawW / 2, yPx - drawH / 2, drawW, drawH);
        } catch {
          // ignore broken sig preview
        }
      } else if (options?.highlightKey === key) {
        ctx.save();
        ctx.strokeStyle = "#047857";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.strokeRect(xPx - boxW / 2, yPx - boxH / 2, boxW, boxH);
        ctx.fillStyle = "#047857";
        ctx.font = `600 ${Math.round(16 * scale)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Area Tanda Tangan", xPx, yPx);
        ctx.restore();
      }
      continue;
    }

    const text = getElementTextValue(key, template, data);
    if (!text) continue;

    ctx.save();
    ctx.font = resolveCanvasFont(el, scale);
    ctx.fillStyle = el.color || "#0f172a";
    ctx.textAlign = el.align || "center";
    ctx.textBaseline = "middle";

    const maxWidth = ((el.maxWidthPct ?? 80) / 100) * w;
    const lineHeight = Math.round(el.fontSize * scale * 1.24);
    drawWrappedCenteredText(ctx, text, xPx, yPx, maxWidth, lineHeight);

    if (options?.highlightKey === key) {
      const m = ctx.measureText(text);
      const boxW = Math.min(maxWidth, m.width) + 28 * scale;
      const boxH = Math.max(lineHeight + 16 * scale, 36 * scale);
      let left = xPx - boxW / 2;
      if (el.align === "left") left = xPx - 14 * scale;
      if (el.align === "right") left = xPx - boxW + 14 * scale;
      ctx.strokeStyle = "#059669";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(left, yPx - boxH / 2, boxW, boxH);
    }
    ctx.restore();
  }
}

export async function downloadCertificatePng(
  template: CertificateTemplateConfig,
  data: CertificateRenderData
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderCertificateToCanvas(canvas, template, data);
  const safeCode = data.certificateCode.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `Sertifikat-${safeCode}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadCertificatePdf(
  template: CertificateTemplateConfig,
  data: CertificateRenderData
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderCertificateToCanvas(canvas, template, data);
  const imgData = canvas.toDataURL("image/jpeg", 0.94);

  const { jsPDF } = await import("jspdf");
  const isLandscape = (template.canvasWidth || 1600) >= (template.canvasHeight || 1131);
  const pdf = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, "JPEG", 0, 0, pageW, pageH, undefined, "FAST");

  const safeCode = data.certificateCode.replace(/[^a-zA-Z0-9_-]+/g, "_");
  pdf.save(`Sertifikat-${safeCode}.pdf`);
}
