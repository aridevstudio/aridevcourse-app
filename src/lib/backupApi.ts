import {
  Timestamp,
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  writeBatch,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "./firebaseDb";
import { formatReadableError } from "./api";
import {
  isSafeHttpUrl,
  isSafeObjectKey,
  sanitizeHttpUrl,
  sanitizeMediaUrl,
  stripUnsafeDeep,
} from "./urlSafety";

export const BACKUP_SCHEMA_VERSION = 2;
const LAST_BACKUP_STORAGE_KEY = "aridev_last_firestore_backup_meta";

export type BackupCollectionName =
  | "courses"
  | "documentation"
  | "events"
  | "mentors"
  | "faqs"
  | "site_settings"
  | "inquiries"
  | "belajar_courses"
  | "belajar_chapters"
  | "belajar_lessons"
  | "belajar_lesson_media"
  | "belajar_students"
  | "belajar_enrollments"
  | "belajar_progress"
  | "belajar_discussions"
  | "belajar_reviews"
  | "belajar_payments"
  | "belajar_payment_proofs"
  | "event_meeting_access"
  | "event_tickets"
  | "event_ticket_proofs";

export interface BackupCollectionMeta {
  name: BackupCollectionName;
  label: string;
  group: "Konten Website" | "LMS Kelas Video" | "Pengguna & Transaksi";
  idField: "id" | "key" | "lessonId" | "paymentId" | "eventId" | "ticketId";
  compositeId?: boolean;
  noList?: boolean;
  description: string;
}

export const BACKUP_COLLECTIONS: BackupCollectionMeta[] = [
  {
    name: "courses",
    label: "Program & Kursus",
    group: "Konten Website",
    idField: "id",
    description: "Katalog program pelatihan, silabus, dan harga.",
  },
  {
    name: "documentation",
    label: "Dokumentasi & Galeri",
    group: "Konten Website",
    idField: "id",
    description: "Foto kegiatan, workshop, dan portofolio.",
  },
  {
    name: "events",
    label: "Event & Seminar",
    group: "Konten Website",
    idField: "id",
    description: "Agenda mendatang dan arsip event.",
  },
  {
    name: "mentors",
    label: "Mentor",
    group: "Konten Website",
    idField: "id",
    description: "Profil instruktur dan sertifikasi.",
  },
  {
    name: "faqs",
    label: "FAQ Beranda",
    group: "Konten Website",
    idField: "id",
    description: "Daftar tanya jawab di halaman utama.",
  },
  {
    name: "site_settings",
    label: "Pengaturan & Rekening",
    group: "Konten Website",
    idField: "key",
    description: "Profil perusahaan dan info rekening pembayaran LMS.",
  },
  {
    name: "inquiries",
    label: "Kotak Masuk Konsultasi",
    group: "Konten Website",
    idField: "id",
    description: "Pesan formulir kontak dari pengunjung.",
  },
  {
    name: "belajar_courses",
    label: "LMS: Kelas Video",
    group: "LMS Kelas Video",
    idField: "id",
    description: "Katalog kelas video mandiri.",
  },
  {
    name: "belajar_chapters",
    label: "LMS: Bab Kelas",
    group: "LMS Kelas Video",
    idField: "id",
    description: "Struktur modul dan urutan bab.",
  },
  {
    name: "belajar_lessons",
    label: "LMS: Daftar Materi",
    group: "LMS Kelas Video",
    idField: "id",
    description: "Judul, ringkasan, dan durasi tiap materi.",
  },
  {
    name: "belajar_lesson_media",
    label: "LMS: Link Video & Resource",
    group: "LMS Kelas Video",
    idField: "lessonId",
    description: "URL video dan lampiran tiap materi LMS.",
  },
  {
    name: "belajar_discussions",
    label: "LMS: Diskusi Materi",
    group: "LMS Kelas Video",
    idField: "id",
    description: "Komentar tanya jawab siswa dan mentor.",
  },
  {
    name: "belajar_reviews",
    label: "LMS: Ulasan Lulusan",
    group: "Pengguna & Transaksi",
    idField: "id",
    compositeId: true,
    description: "Rating bintang dan testimoni siswa setelah menyelesaikan kelas.",
  },
  {
    name: "belajar_students",
    label: "Akun Siswa LMS",
    group: "Pengguna & Transaksi",
    idField: "id",
    description: "Profil dan status aktif siswa terdaftar.",
  },
  {
    name: "belajar_enrollments",
    label: "Pendaftaran Kelas",
    group: "Pengguna & Transaksi",
    idField: "id",
    compositeId: true,
    description: "Akses kelas aktif dan kode sertifikat.",
  },
  {
    name: "belajar_progress",
    label: "Progres & Catatan Belajar",
    group: "Pengguna & Transaksi",
    idField: "id",
    compositeId: true,
    description: "Status selesai materi dan catatan siswa.",
  },
  {
    name: "belajar_payments",
    label: "Riwayat Pembayaran",
    group: "Pengguna & Transaksi",
    idField: "id",
    description: "Invoice, nominal, dan status verifikasi.",
  },
  {
    name: "belajar_payment_proofs",
    label: "Berkas Bukti Transfer",
    group: "Pengguna & Transaksi",
    idField: "paymentId",
    noList: true,
    description: "Gambar/PDF bukti transfer (membuat ukuran file lebih besar).",
  },
  {
    name: "event_meeting_access",
    label: "Akses Meeting & Google Maps Event",
    group: "Konten Website",
    idField: "eventId",
    description: "Link Zoom/Google Meet & link Google Maps lokasi privat per event.",
  },
  {
    name: "event_tickets",
    label: "Tiket & Kehadiran Event",
    group: "Pengguna & Transaksi",
    idField: "id",
    compositeId: true,
    description: "Pesanan tiket event, status bayar, dan riwayat check-in offline.",
  },
  {
    name: "event_ticket_proofs",
    label: "Bukti Transfer Tiket Event",
    group: "Pengguna & Transaksi",
    idField: "ticketId",
    compositeId: true,
    noList: true,
    description: "Gambar/PDF bukti transfer pembelian tiket event.",
  },
];

const COLLECTION_META_MAP = new Map<BackupCollectionName, BackupCollectionMeta>(
  BACKUP_COLLECTIONS.map((c) => [c.name, c])
);

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;

export interface BackupDocumentPayload {
  _docId: string;
  [key: string]: unknown;
}

export interface BackupFilePayload {
  schemaVersion: number;
  app: string;
  engine: string;
  exportedAt: string;
  exportedBy: string;
  checksum?: string;
  counts: Record<string, number>;
  data: Record<string, BackupDocumentPayload[]>;
}

export interface LastBackupMeta {
  exportedAt: string;
  totalDocs: number;
  fileName: string;
  collectionsCount: number;
}

export interface ParsedBackupPreview {
  valid: boolean;
  schemaVersion: number;
  exportedAt: string;
  exportedBy: string;
  fileName: string;
  fileSizeBytes: number;
  checksumStatus: "valid" | "mismatch" | "missing";
  availableCollections: {
    meta: BackupCollectionMeta;
    count: number;
    validCount: number;
    invalidCount: number;
  }[];
  totalDocs: number;
  warnings: string[];
  data: Partial<Record<BackupCollectionName, BackupDocumentPayload[]>>;
}

export type BackupRestoreMode = "merge" | "insert_only" | "replace";

export interface BackupProgress {
  phase: "reading" | "writing" | "deleting" | "done";
  currentCollection: string;
  completed: number;
  total: number;
  message: string;
}

export interface CollectionRestoreStats {
  collection: BackupCollectionName;
  label: string;
  created: number;
  updated: number;
  skipped: number;
  deleted: number;
  failed: number;
  errors: string[];
}

export interface BackupImportResult {
  mode: BackupRestoreMode;
  totalCreated: number;
  totalUpdated: number;
  totalSkipped: number;
  totalDeleted: number;
  totalFailed: number;
  details: CollectionRestoreStats[];
  completedAt: string;
}

export interface BackupExportResult {
  fileName: string;
  totalDocs: number;
  counts: Record<string, number>;
  exportedAt: string;
  warnings: string[];
}

export function getLastBackupMeta(): LastBackupMeta | null {
  try {
    const raw = window.localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastBackupMeta>;
    if (typeof parsed.exportedAt !== "string" || typeof parsed.totalDocs !== "number") {
      return null;
    }
    return {
      exportedAt: parsed.exportedAt,
      totalDocs: parsed.totalDocs,
      fileName: typeof parsed.fileName === "string" ? parsed.fileName : "",
      collectionsCount:
        typeof parsed.collectionsCount === "number" ? parsed.collectionsCount : 0,
    };
  } catch {
    return null;
  }
}

function saveLastBackupMeta(meta: LastBackupMeta): void {
  try {
    window.localStorage.setItem(LAST_BACKUP_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefinedDeep<T>(value: T): T {
  return stripUnsafeDeep(value);
}

function serializeValue(val: unknown): unknown {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (Array.isArray(val)) {
    return val.map((item) => serializeValue(item));
  }
  if (isPlainObject(val)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        out[k] = serializeValue(v);
      }
    }
    return out;
  }
  return val;
}

function parseIsoTimestamp(val: unknown): Timestamp | null {
  if (val instanceof Timestamp) return val;
  if (typeof val === "string" && val.length >= 10) {
    const ms = Date.parse(val);
    if (Number.isFinite(ms)) {
      return Timestamp.fromMillis(ms);
    }
  }
  if (isPlainObject(val) && typeof val.seconds === "number") {
    return new Timestamp(val.seconds, typeof val.nanoseconds === "number" ? val.nanoseconds : 0);
  }
  return null;
}

async function computeChecksum(data: Record<string, unknown>): Promise<string | undefined> {
  try {
    if (!window.crypto?.subtle) return undefined;
    const keys = Object.keys(data).sort();
    const canonical: Record<string, unknown> = {};
    for (const key of keys) {
      canonical[key] = data[key];
    }
    const bytes = new TextEncoder().encode(JSON.stringify(canonical));
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return undefined;
  }
}

async function fetchAllDocsPaginated(colName: string): Promise<QueryDocumentSnapshot<DocumentData>[]> {
  const results: QueryDocumentSnapshot<DocumentData>[] = [];
  const pageSize = 400;
  let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;

  while (true) {
    const q: Query<DocumentData> = lastDoc
      ? query(collection(db, colName), orderBy(documentId()), startAfter(lastDoc), limit(pageSize))
      : query(collection(db, colName), orderBy(documentId()), limit(pageSize));
    const snap: QuerySnapshot<DocumentData> = await getDocs(q);
    if (snap.empty) break;
    results.push(...snap.docs);
    if (snap.size < pageSize) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }
  return results;
}

function getBackupDocId(meta: BackupCollectionMeta, raw: Record<string, unknown>): string {
  const candidate =
    typeof raw._docId === "string" && raw._docId.trim()
      ? raw._docId.trim()
      : typeof raw[meta.idField] === "string" && (raw[meta.idField] as string).trim()
      ? (raw[meta.idField] as string).trim()
      : typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim()
      : "";
  return candidate;
}

function isValidDocIdForMeta(meta: BackupCollectionMeta, id: string): boolean {
  const maxLen = meta.compositeId ? 260 : 128;
  const minLen = meta.compositeId ? 3 : 1;
  return id.length >= minLen && id.length <= maxLen && VALID_ID_RE.test(id);
}

function formatBackupTimestampForFilename(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}`;
}

export async function exportFirestoreBackup(options?: {
  collections?: BackupCollectionName[];
  includeProofs?: boolean;
  onProgress?: (msg: string, current: number, total: number) => void;
}): Promise<BackupExportResult> {
  if (!auth.currentUser) {
    throw new Error("Silakan login sebagai admin terlebih dahulu.");
  }

  const includeProofs = options?.includeProofs !== false;
  const requested =
    options?.collections && options.collections.length > 0
      ? options.collections
      : BACKUP_COLLECTIONS.filter(
          (c) =>
            includeProofs ||
            (c.name !== "belajar_payment_proofs" && c.name !== "event_ticket_proofs")
        ).map((c) => c.name);

  const selected = Array.from(new Set(requested)).filter((name) =>
    COLLECTION_META_MAP.has(name)
  );
  if (selected.length === 0) {
    throw new Error("Pilih minimal satu koleksi untuk dibackup.");
  }

  const dataMap: Record<string, BackupDocumentPayload[]> = {};
  const counts: Record<string, number> = {};
  const warnings: string[] = [];
  let paymentDocsForProofs: BackupDocumentPayload[] = [];
  let eventTicketDocsForProofs: BackupDocumentPayload[] = [];
  let totalDocs = 0;

  for (let i = 0; i < selected.length; i++) {
    const colName = selected[i];
    const meta = COLLECTION_META_MAP.get(colName)!;
    options?.onProgress?.(`Membaca ${meta.label}...`, i, selected.length);

    if (colName === "belajar_payment_proofs") {
      // Rules prohibit listing proofs directly; fetch individually from payments with hasProof === true
      let paymentsSource = paymentDocsForProofs;
      if (paymentsSource.length === 0 && !selected.includes("belajar_payments")) {
        try {
          const payDocs = await fetchAllDocsPaginated("belajar_payments");
          paymentsSource = payDocs.map((d) => ({
            _docId: d.id,
            ...(serializeValue(d.data()) as Record<string, unknown>),
          }));
        } catch (err) {
          warnings.push(
            `Daftar pembayaran tidak dapat dibaca untuk bukti transfer: ${formatReadableError(err)}`
          );
          dataMap[colName] = [];
          counts[colName] = 0;
          continue;
        }
      }

      const proofs: BackupDocumentPayload[] = [];
      const withProof = paymentsSource.filter((p) => p.hasProof === true && typeof p._docId === "string");
      for (const p of withProof) {
        try {
          const proofSnap = await getDoc(doc(db, "belajar_payment_proofs", p._docId));
          if (proofSnap.exists()) {
            proofs.push({
              _docId: proofSnap.id,
              ...(serializeValue(proofSnap.data()) as Record<string, unknown>),
            });
          }
        } catch (err) {
          warnings.push(
            `Bukti transfer ${p._docId} gagal dibaca: ${formatReadableError(err)}`
          );
        }
      }
      dataMap[colName] = proofs;
      counts[colName] = proofs.length;
      totalDocs += proofs.length;
      continue;
    }

    if (colName === "event_ticket_proofs") {
      let ticketsSource = eventTicketDocsForProofs;
      if (ticketsSource.length === 0 && !selected.includes("event_tickets")) {
        try {
          const tDocs = await fetchAllDocsPaginated("event_tickets");
          ticketsSource = tDocs.map((d) => ({
            _docId: d.id,
            ...(serializeValue(d.data()) as Record<string, unknown>),
          }));
        } catch (err) {
          warnings.push(
            `Daftar tiket event tidak dapat dibaca untuk bukti transfer: ${formatReadableError(err)}`
          );
          dataMap[colName] = [];
          counts[colName] = 0;
          continue;
        }
      }

      const proofs: BackupDocumentPayload[] = [];
      const withProof = ticketsSource.filter((t) => t.hasProof === true && typeof t._docId === "string");
      for (const t of withProof) {
        try {
          const proofSnap = await getDoc(doc(db, "event_ticket_proofs", t._docId));
          if (proofSnap.exists()) {
            proofs.push({
              _docId: proofSnap.id,
              ...(serializeValue(proofSnap.data()) as Record<string, unknown>),
            });
          }
        } catch (err) {
          warnings.push(
            `Bukti tiket ${t._docId} gagal dibaca: ${formatReadableError(err)}`
          );
        }
      }
      dataMap[colName] = proofs;
      counts[colName] = proofs.length;
      totalDocs += proofs.length;
      continue;
    }

    try {
      const docs = await fetchAllDocsPaginated(colName);
      const serialized = docs.map((d) => ({
        _docId: d.id,
        ...(serializeValue(d.data()) as Record<string, unknown>),
      }));
      dataMap[colName] = serialized;
      counts[colName] = serialized.length;
      totalDocs += serialized.length;

      if (colName === "belajar_payments") {
        paymentDocsForProofs = serialized;
      } else if (colName === "event_tickets") {
        eventTicketDocsForProofs = serialized;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  }

  options?.onProgress?.("Membuat checksum & menyiapkan file...", selected.length, selected.length);

  const now = new Date();
  const exportedAt = now.toISOString();
  const checksum = await computeChecksum(dataMap);

  const payload: BackupFilePayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    app: "Tekunara",
    engine: "Firebase Firestore",
    exportedAt,
    exportedBy: auth.currentUser.email ?? "admin",
    checksum,
    counts,
    data: dataMap,
  };

  const fileName = `tekunara-firestore-backup-${formatBackupTimestampForFilename(now)}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  saveLastBackupMeta({
    exportedAt,
    totalDocs,
    fileName,
    collectionsCount: selected.length,
  });

  return { fileName, totalDocs, counts, exportedAt, warnings };
}

export async function parseAndValidateBackupFile(file: File): Promise<ParsedBackupPreview> {
  if (!file.name.toLowerCase().endsWith(".json") && file.type && file.type !== "application/json") {
    throw new Error("Format file tidak valid. Harap unggah file backup berformat .json.");
  }
  if (file.size > 40 * 1024 * 1024) {
    throw new Error("Ukuran file backup terlalu besar (maksimal 40 MB).");
  }

  const text = await file.text();
  let rawJson: unknown;
  try {
    rawJson = JSON.parse(text);
  } catch {
    throw new Error("File JSON tidak dapat dibaca atau rusak.");
  }

  if (!isPlainObject(rawJson) || !isPlainObject(rawJson.data)) {
    throw new Error(
      "Struktur file backup tidak dikenali. Pastikan file berasal dari fitur Backup JSON Tekunara."
    );
  }

  const schemaVersion = typeof rawJson.schemaVersion === "number" ? rawJson.schemaVersion : 1;
  const exportedAt =
    typeof rawJson.exportedAt === "string" ? rawJson.exportedAt : new Date().toISOString();
  const exportedBy =
    typeof rawJson.exportedBy === "string" ? rawJson.exportedBy : "Tidak diketahui";
  const rawData = rawJson.data as Record<string, unknown>;
  const warnings: string[] = [];

  let checksumStatus: "valid" | "mismatch" | "missing" = "missing";
  if (typeof rawJson.checksum === "string" && rawJson.checksum.length > 0) {
    const computed = await computeChecksum(rawData);
    if (computed) {
      checksumStatus = computed === rawJson.checksum ? "valid" : "mismatch";
      if (checksumStatus === "mismatch") {
        warnings.push(
          "Checksum file tidak cocok dengan isi data (file mungkin pernah diubah manual)."
        );
      }
    }
  } else {
    warnings.push("File backup versi lama (tanpa checksum integritas).");
  }

  const parsedData: Partial<Record<BackupCollectionName, BackupDocumentPayload[]>> = {};
  const availableCollections: ParsedBackupPreview["availableCollections"] = [];
  let totalDocs = 0;

  for (const key of Object.keys(rawData)) {
    const meta = COLLECTION_META_MAP.get(key as BackupCollectionName);
    if (!meta) {
      warnings.push(`Koleksi "${key}" diabaikan karena tidak dikenal oleh sistem.`);
      continue;
    }
    const items = rawData[key];
    if (!Array.isArray(items)) {
      warnings.push(`Data koleksi "${meta.label}" bukan berupa daftar dan dilewati.`);
      continue;
    }

    const validDocs: BackupDocumentPayload[] = [];
    let invalidCount = 0;
    for (const item of items) {
      if (!isPlainObject(item)) {
        invalidCount++;
        continue;
      }
      const docId = getBackupDocId(meta, item);
      if (!isValidDocIdForMeta(meta, docId)) {
        invalidCount++;
        continue;
      }
      validDocs.push(stripUnsafeDeep({ ...item, _docId: docId }));
    }

    if (invalidCount > 0) {
      warnings.push(
        `${invalidCount} dokumen pada "${meta.label}" memiliki ID tidak valid dan akan dilewati.`
      );
    }

    parsedData[meta.name] = validDocs;
    availableCollections.push({
      meta,
      count: items.length,
      validCount: validDocs.length,
      invalidCount,
    });
    totalDocs += validDocs.length;
  }

  if (availableCollections.length === 0) {
    throw new Error("File backup tidak berisi koleksi yang valid untuk dipulihkan.");
  }

  return {
    valid: totalDocs > 0 || availableCollections.length > 0,
    schemaVersion,
    exportedAt,
    exportedBy,
    fileName: file.name,
    fileSizeBytes: file.size,
    checksumStatus,
    availableCollections,
    totalDocs,
    warnings,
    data: parsedData,
  };
}

function pickFields(source: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    if (isSafeObjectKey(k) && Object.prototype.hasOwnProperty.call(source, k) && source[k] !== undefined) {
      out[k] = source[k];
    }
  }
  return out;
}

function normalizeDocForWrite(
  meta: BackupCollectionMeta,
  rawDoc: BackupDocumentPayload,
  docId: string,
  isExisting: boolean,
  existingData: Record<string, unknown> | undefined
): { kind: "create" | "update" | "skip"; data: Record<string, unknown> } {
  const base: Record<string, unknown> = { ...rawDoc };
  delete base._docId;
  const cleaned = stripUndefinedDeep(base);

  const createdTs = parseIsoTimestamp(cleaned.createdAt) ?? serverTimestamp();

  const applyUpdateTimestamps = (payload: Record<string, unknown>) => {
    delete payload.createdAt;
    payload.updatedAt = serverTimestamp();
    return payload;
  };

  switch (meta.name) {
    case "faqs": {
      const data = pickFields(cleaned, ["id", "question", "answer", "sortOrder", "isPublished"]);
      data.id = docId;
      data.question = String(data.question ?? "").slice(0, 500) || "Pertanyaan";
      data.answer = String(data.answer ?? "").slice(0, 4000) || "-";
      data.sortOrder = typeof data.sortOrder === "number" ? data.sortOrder : 0;
      data.isPublished = Boolean(data.isPublished ?? true);
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "site_settings": {
      const inner = isPlainObject(cleaned.data) ? stripUnsafeDeep(cleaned.data) : {};
      if (docId === "company_profile") {
        if ("websiteUrl" in inner) inner.websiteUrl = sanitizeHttpUrl(inner.websiteUrl, 500);
        if ("instagram" in inner) inner.instagram = sanitizeHttpUrl(inner.instagram, 300);
        if ("linkedin" in inner) inner.linkedin = sanitizeHttpUrl(inner.linkedin, 300);
        if ("youtube" in inner) inner.youtube = sanitizeHttpUrl(inner.youtube, 300);
        if ("github" in inner) inner.github = sanitizeHttpUrl(inner.github, 300);
      } else if (docId === "belajar_payment_info") {
        if ("qrisImageUrl" in inner) inner.qrisImageUrl = sanitizeMediaUrl(inner.qrisImageUrl, 600000);
      }
      const data: Record<string, unknown> = {
        key: docId,
        data: inner,
        updatedAt: serverTimestamp(),
      };
      return isExisting ? { kind: "update", data } : { kind: "create", data };
    }

    case "inquiries": {
      if (isExisting) {
        // firestore.rules only allows updating ['status', 'adminNotes', 'updatedAt'] on inquiries
        const status =
          cleaned.status === "baru" || cleaned.status === "diproses" || cleaned.status === "selesai"
            ? cleaned.status
            : "baru";
        return {
          kind: "update",
          data: {
            status,
            adminNotes: String(cleaned.adminNotes ?? "").slice(0, 2000),
            updatedAt: serverTimestamp(),
          },
        };
      }
      return {
        kind: "create",
        data: {
          id: docId,
          fullName: String(cleaned.fullName ?? "").slice(0, 160) || "Pengunjung",
          email: String(cleaned.email ?? "").slice(0, 200) || "info@aridevstudio.com",
          phone: String(cleaned.phone ?? "").slice(0, 40),
          interest: String(cleaned.interest ?? "").slice(0, 200) || "Konsultasi",
          format: String(cleaned.format ?? "").slice(0, 80) || "Online",
          message: String(cleaned.message ?? "").slice(0, 4000) || "(Pesan dipulihkan dari backup)",
          status: "baru",
          adminNotes: "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      };
    }

    case "belajar_students": {
      const authProvider =
        cleaned.authProvider === "google" ||
        cleaned.authProvider === "password" ||
        cleaned.authProvider === "both"
          ? cleaned.authProvider
          : "google";
      const data: Record<string, unknown> = {
        id: docId,
        fullName: String(cleaned.fullName ?? "").slice(0, 160) || "Siswa",
        email: String(cleaned.email ?? "").slice(0, 200) || "siswa@aridevstudio.com",
        phone: String(cleaned.phone ?? "").slice(0, 40),
        avatarUrl: sanitizeMediaUrl(cleaned.avatarUrl, 600),
        authProvider,
        isActive: cleaned.isActive !== false,
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_chapters": {
      const data: Record<string, unknown> = {
        id: docId,
        courseId: String(cleaned.courseId ?? "").slice(0, 128),
        title: String(cleaned.title ?? "").slice(0, 200) || "Bab",
        sortOrder: typeof cleaned.sortOrder === "number" ? cleaned.sortOrder : 0,
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_lessons": {
      const data: Record<string, unknown> = {
        id: docId,
        chapterId: String(cleaned.chapterId ?? "").slice(0, 128),
        courseId: String(cleaned.courseId ?? "").slice(0, 128),
        title: String(cleaned.title ?? "").slice(0, 200) || "Materi",
        summary: String(cleaned.summary ?? "").slice(0, 2000),
        durationLabel: String(cleaned.durationLabel ?? "").slice(0, 40),
        durationSeconds:
          typeof cleaned.durationSeconds === "number" && cleaned.durationSeconds >= 0
            ? cleaned.durationSeconds
            : 0,
        isFreePreview: Boolean(cleaned.isFreePreview),
        sortOrder: typeof cleaned.sortOrder === "number" ? cleaned.sortOrder : 0,
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_lesson_media": {
      const resources = Array.isArray(cleaned.resources)
        ? cleaned.resources
            .slice(0, 20)
            .map((r) => {
              const obj = isPlainObject(r) ? r : {};
              return {
                title: String(obj.title ?? "").trim().slice(0, 120),
                url: sanitizeHttpUrl(obj.url, 500),
              };
            })
            .filter((r) => Boolean(r.title) && isSafeHttpUrl(r.url))
        : [];
      const data: Record<string, unknown> = {
        lessonId: docId,
        courseId: String(cleaned.courseId ?? "").slice(0, 128),
        isFreePreview: Boolean(cleaned.isFreePreview),
        videoUrl: sanitizeHttpUrl(cleaned.videoUrl, 1000),
        resources,
        updatedAt: serverTimestamp(),
      };
      return isExisting ? { kind: "update", data } : { kind: "create", data };
    }

    case "belajar_enrollments": {
      const studentId = isExisting
        ? String(existingData?.studentId ?? cleaned.studentId ?? "")
        : String(cleaned.studentId ?? "");
      const courseId = isExisting
        ? String(existingData?.courseId ?? cleaned.courseId ?? "")
        : String(cleaned.courseId ?? "");
      const accessStatus =
        cleaned.accessStatus === "aktif" ||
        cleaned.accessStatus === "menunggu_konfirmasi" ||
        cleaned.accessStatus === "dibatalkan"
          ? cleaned.accessStatus
          : "aktif";
      const data: Record<string, unknown> = {
        id: docId,
        studentId,
        courseId,
        priceSnapshot:
          typeof cleaned.priceSnapshot === "number" && cleaned.priceSnapshot >= 0
            ? cleaned.priceSnapshot
            : 0,
        accessStatus,
        lastLessonId: String(cleaned.lastLessonId ?? "").slice(0, 128),
        certificateCode: String(cleaned.certificateCode ?? "").slice(0, 80),
        completedAt:
          typeof cleaned.completedAt === "string" && cleaned.completedAt.length > 0
            ? cleaned.completedAt.slice(0, 60)
            : null,
        adminNotes: String(cleaned.adminNotes ?? "").slice(0, 1000),
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_progress": {
      const studentId = isExisting
        ? String(existingData?.studentId ?? cleaned.studentId ?? "")
        : String(cleaned.studentId ?? "");
      const courseId = isExisting
        ? String(existingData?.courseId ?? cleaned.courseId ?? "")
        : String(cleaned.courseId ?? "");
      const lessonId = isExisting
        ? String(existingData?.lessonId ?? cleaned.lessonId ?? "")
        : String(cleaned.lessonId ?? "");
      const data: Record<string, unknown> = {
        id: docId,
        studentId,
        courseId,
        lessonId,
        isCompleted: Boolean(cleaned.isCompleted),
        note: String(cleaned.note ?? "").slice(0, 4000),
        updatedAt: serverTimestamp(),
      };
      return isExisting ? { kind: "update", data } : { kind: "create", data };
    }

    case "belajar_discussions": {
      if (isExisting) {
        return {
          kind: "update",
          data: {
            id: docId,
            courseId: String(cleaned.courseId ?? existingData?.courseId ?? "").slice(0, 128),
            lessonId: String(cleaned.lessonId ?? existingData?.lessonId ?? "").slice(0, 128),
            authorType: cleaned.authorType === "mentor" ? "mentor" : "student",
            authorName: String(cleaned.authorName ?? "Peserta").slice(0, 160) || "Peserta",
            studentId:
              typeof cleaned.studentId === "string" && VALID_ID_RE.test(cleaned.studentId)
                ? cleaned.studentId
                : null,
            body: String(cleaned.body ?? "").slice(0, 3000) || "-",
            parentId:
              typeof cleaned.parentId === "string" && VALID_ID_RE.test(cleaned.parentId)
                ? cleaned.parentId
                : null,
            createdAt: existingData?.createdAt ?? createdTs,
          },
        };
      }
      return {
        kind: "create",
        data: {
          id: docId,
          courseId: String(cleaned.courseId ?? "").slice(0, 128),
          lessonId: String(cleaned.lessonId ?? "").slice(0, 128),
          authorType: cleaned.authorType === "mentor" ? "mentor" : "student",
          authorName: String(cleaned.authorName ?? "Peserta").slice(0, 160) || "Peserta",
          studentId:
            typeof cleaned.studentId === "string" && VALID_ID_RE.test(cleaned.studentId)
              ? cleaned.studentId
              : null,
          body: String(cleaned.body ?? "").slice(0, 3000) || "-",
          parentId:
            typeof cleaned.parentId === "string" && VALID_ID_RE.test(cleaned.parentId)
              ? cleaned.parentId
              : null,
          createdAt: serverTimestamp(),
        },
      };
    }

    case "belajar_reviews": {
      const studentId = isExisting
        ? String(existingData?.studentId ?? cleaned.studentId ?? "")
        : String(cleaned.studentId ?? "");
      const courseId = isExisting
        ? String(existingData?.courseId ?? cleaned.courseId ?? "")
        : String(cleaned.courseId ?? "");
      const ratingRaw = Math.round(Number(cleaned.rating ?? 5));
      const rating = Math.min(5, Math.max(1, Number.isFinite(ratingRaw) ? ratingRaw : 5));
      const commentRaw = String(cleaned.comment ?? "").trim();
      const comment = (commentRaw.length >= 10 ? commentRaw : "Kelas sangat bermanfaat.").slice(0, 2000);
      const studentNameRaw = String(cleaned.studentName ?? "").trim();
      const data: Record<string, unknown> = {
        id: docId,
        courseId: courseId.slice(0, 128),
        studentId: studentId.slice(0, 128),
        studentName: (studentNameRaw.length >= 2 ? studentNameRaw : "Peserta Tekunara").slice(0, 160),
        studentAvatarUrl: sanitizeMediaUrl(cleaned.studentAvatarUrl, 600),
        rating,
        comment,
        isPublished: cleaned.isPublished === true,
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_payments": {
      const status =
        cleaned.status === "menunggu_pembayaran" ||
        cleaned.status === "menunggu_verifikasi" ||
        cleaned.status === "disetujui" ||
        cleaned.status === "ditolak"
          ? cleaned.status
          : "menunggu_pembayaran";
      const data: Record<string, unknown> = {
        id: docId,
        invoiceCode: String(
          isExisting ? existingData?.invoiceCode ?? cleaned.invoiceCode : cleaned.invoiceCode ?? ""
        ).slice(0, 60),
        enrollmentId: String(
          isExisting ? existingData?.enrollmentId ?? cleaned.enrollmentId : cleaned.enrollmentId ?? ""
        ).slice(0, 260),
        studentId: String(
          isExisting ? existingData?.studentId ?? cleaned.studentId : cleaned.studentId ?? ""
        ).slice(0, 128),
        courseId: String(
          isExisting ? existingData?.courseId ?? cleaned.courseId : cleaned.courseId ?? ""
        ).slice(0, 128),
        amount: isExisting
          ? Number(existingData?.amount ?? cleaned.amount ?? 0)
          : Math.max(0, Number(cleaned.amount ?? 0)),
        paymentMethod: String(cleaned.paymentMethod ?? "Transfer Bank").slice(0, 80),
        senderName: String(cleaned.senderName ?? "").slice(0, 160),
        senderBank: String(cleaned.senderBank ?? "").slice(0, 100),
        transferDate: String(cleaned.transferDate ?? "").slice(0, 40),
        notes: String(cleaned.notes ?? "").slice(0, 1000),
        hasProof: Boolean(cleaned.hasProof),
        proofMime: String(cleaned.proofMime ?? "").slice(0, 80),
        proofOriginalName: String(cleaned.proofOriginalName ?? "").slice(0, 200),
        status,
        rejectionReason: String(cleaned.rejectionReason ?? "").slice(0, 1000),
        reviewedBy:
          typeof cleaned.reviewedBy === "string" && cleaned.reviewedBy.length > 0
            ? cleaned.reviewedBy.slice(0, 160)
            : null,
        reviewedAt:
          typeof cleaned.reviewedAt === "string" && cleaned.reviewedAt.length > 0
            ? cleaned.reviewedAt.slice(0, 60)
            : null,
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_payment_proofs": {
      const mime =
        cleaned.mime === "image/jpeg" ||
        cleaned.mime === "image/png" ||
        cleaned.mime === "image/webp" ||
        cleaned.mime === "application/pdf"
          ? cleaned.mime
          : "image/jpeg";
      const dataUrl = String(cleaned.dataUrl ?? "");
      if (dataUrl.length < 20 || dataUrl.length > 900000) {
        return { kind: "skip", data: {} };
      }
      const data: Record<string, unknown> = {
        paymentId: docId,
        studentId: String(
          isExisting ? existingData?.studentId ?? cleaned.studentId : cleaned.studentId ?? ""
        ).slice(0, 128),
        mime,
        originalName: String(cleaned.originalName ?? "bukti-transfer").slice(0, 200) || "bukti",
        dataUrl,
        updatedAt: serverTimestamp(),
      };
      return isExisting ? { kind: "update", data } : { kind: "create", data };
    }

    case "event_meeting_access": {
      const data: Record<string, unknown> = {
        eventId: docId,
        meetingPlatform: String(cleaned.meetingPlatform ?? "Zoom").slice(0, 40),
        meetingUrl: sanitizeHttpUrl(cleaned.meetingUrl, 500),
        meetingPasscode: String(cleaned.meetingPasscode ?? "").slice(0, 100),
        accessInstructions: String(cleaned.accessInstructions ?? "").slice(0, 1000),
        googleMapsUrl: sanitizeHttpUrl(cleaned.googleMapsUrl, 800),
        updatedAt: serverTimestamp(),
      };
      return isExisting ? { kind: "update", data } : { kind: "create", data };
    }

    case "event_tickets": {
      const status =
        cleaned.status === "menunggu_pembayaran" ||
        cleaned.status === "menunggu_verifikasi" ||
        cleaned.status === "dikonfirmasi" ||
        cleaned.status === "ditolak"
          ? cleaned.status
          : "menunggu_pembayaran";
      const data: Record<string, unknown> = {
        id: docId,
        ticketCode: String(isExisting ? existingData?.ticketCode ?? cleaned.ticketCode : cleaned.ticketCode ?? docId).slice(0, 40),
        eventId: String(isExisting ? existingData?.eventId ?? cleaned.eventId : cleaned.eventId ?? "").slice(0, 128),
        eventSlug: String(cleaned.eventSlug ?? "").slice(0, 140),
        eventTitle: String(cleaned.eventTitle ?? "Event Tekunara").slice(0, 200),
        eventFormat: String(cleaned.eventFormat ?? "Online").slice(0, 40),
        eventDate: String(cleaned.eventDate ?? "").slice(0, 60),
        eventTime: String(cleaned.eventTime ?? "").slice(0, 60),
        eventLocation: String(cleaned.eventLocation ?? "").slice(0, 200),
        studentId: String(isExisting ? existingData?.studentId ?? cleaned.studentId : cleaned.studentId ?? "").slice(0, 128),
        studentName: String(cleaned.studentName ?? "Peserta").slice(0, 160),
        studentEmail: String(cleaned.studentEmail ?? "peserta@aridevstudio.com").slice(0, 200),
        studentPhone: String(cleaned.studentPhone ?? "").slice(0, 40),
        amount: isExisting
          ? Number(existingData?.amount ?? cleaned.amount ?? 0)
          : Math.max(0, Number(cleaned.amount ?? 0)),
        paymentMethod: String(cleaned.paymentMethod ?? "Transfer Bank").slice(0, 80),
        senderName: String(cleaned.senderName ?? "").slice(0, 160),
        senderBank: String(cleaned.senderBank ?? "").slice(0, 100),
        transferDate: String(cleaned.transferDate ?? "").slice(0, 40),
        notes: String(cleaned.notes ?? "").slice(0, 1000),
        hasProof: Boolean(cleaned.hasProof),
        proofMime: String(cleaned.proofMime ?? "").slice(0, 80),
        proofOriginalName: String(cleaned.proofOriginalName ?? "").slice(0, 200),
        status,
        rejectionReason: String(cleaned.rejectionReason ?? "").slice(0, 1000),
        reviewedBy: typeof cleaned.reviewedBy === "string" && cleaned.reviewedBy.length > 0 ? cleaned.reviewedBy.slice(0, 160) : null,
        reviewedAt: typeof cleaned.reviewedAt === "string" && cleaned.reviewedAt.length > 0 ? cleaned.reviewedAt.slice(0, 60) : null,
        checkedInAt: typeof cleaned.checkedInAt === "string" && cleaned.checkedInAt.length > 0 ? cleaned.checkedInAt.slice(0, 60) : null,
        checkedInBy: typeof cleaned.checkedInBy === "string" && cleaned.checkedInBy.length > 0 ? cleaned.checkedInBy.slice(0, 160) : null,
      };
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "event_ticket_proofs": {
      const mime =
        cleaned.mime === "image/jpeg" ||
        cleaned.mime === "image/png" ||
        cleaned.mime === "image/webp" ||
        cleaned.mime === "application/pdf"
          ? cleaned.mime
          : "image/jpeg";
      const dataUrl = String(cleaned.dataUrl ?? "");
      if (dataUrl.length < 20 || dataUrl.length > 900000) {
        return { kind: "skip", data: {} };
      }
      const data: Record<string, unknown> = {
        ticketId: docId,
        studentId: String(
          isExisting ? existingData?.studentId ?? cleaned.studentId : cleaned.studentId ?? ""
        ).slice(0, 128),
        mime,
        originalName: String(cleaned.originalName ?? "bukti-tiket").slice(0, 200) || "bukti-tiket",
        dataUrl,
        updatedAt: serverTimestamp(),
      };
      return isExisting ? { kind: "update", data } : { kind: "create", data };
    }

    case "courses": {
      const data = pickFields(cleaned, [
        "slug", "title", "category", "categorySlug", "pathType", "description", "longDescription",
        "visualAccent", "level", "levelLabelId", "duration", "totalMeetings", "format", "price",
        "learningOutcomes", "skillsGained", "curriculum", "targetParticipants",
        "prerequisites", "faqs", "instructorId", "isFeatured", "isSampleCurriculum", "seo",
      ]);
      data.id = docId;
      data.slug = String(data.slug ?? docId).slice(0, 140) || docId;
      data.title = String(data.title ?? "Program Tekunara").slice(0, 200) || "Program Tekunara";
      data.category = String(data.category ?? "Teknologi").slice(0, 100) || "Teknologi";
      data.totalMeetings =
        data.totalMeetings === null ||
        data.totalMeetings === undefined ||
        data.totalMeetings === ""
          ? null
          : (() => {
              const n = Math.round(Number(data.totalMeetings));
              return Number.isFinite(n) && n > 0 ? Math.min(500, n) : null;
            })();
      data.thumbnail = sanitizeMediaUrl(cleaned.thumbnail, 600000);
      data.isPublished = Boolean(cleaned.isPublished);
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "documentation": {
      const data = pickFields(cleaned, [
        "title", "category", "location", "dateLabel", "caption",
        "orientation", "objectPosition", "alt", "eventSlug", "isFeatured",
      ]);
      data.id = docId;
      data.title = String(data.title ?? "Dokumentasi").slice(0, 200) || "Dokumentasi";
      data.category = String(data.category ?? "Kegiatan").slice(0, 100) || "Kegiatan";
      data.image = sanitizeMediaUrl(cleaned.image, 600000);
      data.webSrc = sanitizeMediaUrl(cleaned.webSrc ?? cleaned.image, 600000);
      data.alt = String(data.alt ?? data.title).slice(0, 300);
      data.sortOrder = typeof cleaned.sortOrder === "number" ? cleaned.sortOrder : 0;
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "events": {
      const data = pickFields(cleaned, [
        "slug", "title", "category", "description", "longDescription",
        "posterFit", "posterPosition", "eventDate", "startTime", "endTime",
        "location", "format", "registrationDeadline", "ticketPrice", "ticketQuota",
        "meetingPlatform", "offlineCheckInNote", "requirements", "agenda",
        "status", "speaker", "collaborators", "isSampleEvent", "seo",
      ]);
      data.id = docId;
      data.slug = String(data.slug ?? docId).slice(0, 140) || docId;
      data.title = String(data.title ?? "Event Tekunara").slice(0, 200) || "Event Tekunara";
      data.eventDate = String(data.eventDate ?? "").slice(0, 60);
      data.status = String(data.status ?? "upcoming").slice(0, 40) || "upcoming";
      data.poster = sanitizeMediaUrl(cleaned.poster, 600000);
      data.posterWebSrc = sanitizeMediaUrl(cleaned.posterWebSrc ?? cleaned.poster, 600000);
      data.registrationUrl = sanitizeHttpUrl(cleaned.registrationUrl, 500);
      data.meetingUrl = sanitizeHttpUrl(cleaned.meetingUrl, 500);
      data.galleryPhotos = Array.isArray(cleaned.galleryPhotos)
        ? cleaned.galleryPhotos
            .slice(0, 30)
            .map((gp) => {
              const g = isPlainObject(gp) ? gp : {};
              return {
                src: sanitizeMediaUrl(g.src, 600000),
                webSrc: sanitizeMediaUrl(g.webSrc ?? g.src, 600000),
                alt: String(g.alt ?? data.title).slice(0, 300),
                caption: String(g.caption ?? "").slice(0, 500),
                orientation: g.orientation === "portrait" ? "portrait" : "landscape",
              };
            })
            .filter((g) => Boolean(g.src))
        : [];
      data.isPublished = Boolean(cleaned.isPublished);
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "mentors": {
      const data = pickFields(cleaned, [
        "name", "role", "industryBackground", "experienceLabel", "photoPosition",
        "bio", "experienceHighlights", "credentialsTitle", "certifications",
        "specialties", "isVerified",
      ]);
      data.id = docId;
      data.name = String(data.name ?? "Mentor").slice(0, 160) || "Mentor";
      data.role = String(data.role ?? "Praktisi").slice(0, 160) || "Praktisi";
      data.photo = sanitizeMediaUrl(cleaned.photo, 600000);
      data.portfolioUrl = sanitizeHttpUrl(cleaned.portfolioUrl, 500);
      data.sortOrder = typeof cleaned.sortOrder === "number" ? cleaned.sortOrder : 0;
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    case "belajar_courses": {
      const data = pickFields(cleaned, [
        "slug", "title", "subtitle", "description", "category", "level",
        "totalDurationLabel", "tools", "outcomes", "instructorId", "isFeatured",
      ]);
      data.id = docId;
      data.slug = String(data.slug ?? docId).slice(0, 140) || docId;
      data.title = String(data.title ?? "Kelas Tekunara").slice(0, 200) || "Kelas Tekunara";
      data.thumbnail = sanitizeMediaUrl(cleaned.thumbnail, 600000);
      data.trailerUrl = sanitizeHttpUrl(cleaned.trailerUrl, 500);
      data.isPublished = Boolean(cleaned.isPublished);
      data.sortOrder = typeof cleaned.sortOrder === "number" ? cleaned.sortOrder : 0;
      data.price = typeof cleaned.price === "number" && cleaned.price >= 0 ? cleaned.price : 0;
      return isExisting
        ? { kind: "update", data: applyUpdateTimestamps(data) }
        : { kind: "create", data: { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() } };
    }

    default:
      return { kind: "skip", data: {} };
  }
}

export async function importFirestoreBackup(
  parsed: ParsedBackupPreview,
  options: {
    mode: BackupRestoreMode;
    collections: BackupCollectionName[];
    onProgress?: (p: BackupProgress) => void;
  }
): Promise<BackupImportResult> {
  if (!auth.currentUser) {
    throw new Error("Silakan login sebagai admin terlebih dahulu.");
  }

  const selected = BACKUP_COLLECTIONS.map((c) => c.name).filter(
    (name) => options.collections.includes(name) && Array.isArray(parsed.data[name])
  );
  if (selected.length === 0) {
    throw new Error("Pilih minimal satu koleksi dari file backup untuk dipulihkan.");
  }

  const totalDocsToProcess = selected.reduce(
    (sum, name) => sum + (parsed.data[name]?.length ?? 0),
    0
  );
  let processedSoFar = 0;

  const details: CollectionRestoreStats[] = [];
  let totalCreated = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  let totalDeleted = 0;
  let totalFailed = 0;

  const BATCH_SIZE = 150;

  for (const colName of selected) {
    const meta = COLLECTION_META_MAP.get(colName)!;
    const incomingDocs = parsed.data[colName] ?? [];
    const stat: CollectionRestoreStats = {
      collection: colName,
      label: meta.label,
      created: 0,
      updated: 0,
      skipped: 0,
      deleted: 0,
      failed: 0,
      errors: [],
    };

    options.onProgress?.({
      phase: "reading",
      currentCollection: meta.label,
      completed: processedSoFar,
      total: Math.max(1, totalDocsToProcess),
      message: `Memeriksa data lama di ${meta.label}...`,
    });

    // Map existing doc IDs & raw data (skip list for noList collections like payment proofs)
    const existingMap = new Map<string, Record<string, unknown>>();
    if (!meta.noList) {
      try {
        const existingDocs = await fetchAllDocsPaginated(colName);
        for (const d of existingDocs) {
          existingMap.set(d.id, d.data() as Record<string, unknown>);
        }
      } catch (err) {
        stat.errors.push(`Gagal membaca koleksi lama: ${formatReadableError(err)}`);
        stat.failed += incomingDocs.length;
        totalFailed += incomingDocs.length;
        details.push(stat);
        processedSoFar += incomingDocs.length;
        continue;
      }
    } else {
      // Check existence individually for proofs
      for (const item of incomingDocs) {
        try {
          const snap = await getDoc(doc(db, colName, item._docId));
          if (snap.exists()) {
            existingMap.set(snap.id, snap.data() as Record<string, unknown>);
          }
        } catch {
          // Treat as non-existing
        }
      }
    }

    // Prepare write operations
    const ops: {
      docId: string;
      kind: "create" | "update";
      data: Record<string, unknown>;
    }[] = [];

    for (const rawItem of incomingDocs) {
      const docId = rawItem._docId;
      const isExisting = existingMap.has(docId);

      if (isExisting && options.mode === "insert_only") {
        stat.skipped++;
        processedSoFar++;
        continue;
      }

      const prepared = normalizeDocForWrite(
        meta,
        rawItem,
        docId,
        isExisting,
        existingMap.get(docId)
      );
      if (prepared.kind === "skip") {
        stat.skipped++;
        processedSoFar++;
        continue;
      }
      ops.push({ docId, kind: prepared.kind, data: prepared.data });
    }

    // Commit upserts in safe chunks
    for (let i = 0; i < ops.length; i += BATCH_SIZE) {
      const chunk = ops.slice(i, i + BATCH_SIZE);
      options.onProgress?.({
        phase: "writing",
        currentCollection: meta.label,
        completed: processedSoFar,
        total: Math.max(1, totalDocsToProcess),
        message: `Memulihkan ${meta.label} (${Math.min(i + chunk.length, ops.length)}/${ops.length})...`,
      });

      const batch = writeBatch(db);
      for (const op of chunk) {
        const ref = doc(db, colName, op.docId);
        if (op.kind === "update") {
          batch.update(ref, op.data);
        } else {
          batch.set(ref, op.data);
        }
      }

      try {
        await batch.commit();
        for (const op of chunk) {
          if (op.kind === "update") stat.updated++;
          else stat.created++;
        }
      } catch (chunkErr) {
        // Fallback: retry each document individually so valid records still succeed
        for (const op of chunk) {
          try {
            const single = writeBatch(db);
            const ref = doc(db, colName, op.docId);
            if (op.kind === "update") single.update(ref, op.data);
            else single.set(ref, op.data);
            await single.commit();
            if (op.kind === "update") stat.updated++;
            else stat.created++;
          } catch (docErr) {
            stat.failed++;
            if (stat.errors.length < 5) {
              stat.errors.push(`ID ${op.docId}: ${formatReadableError(docErr || chunkErr)}`);
            }
          }
        }
      }

      processedSoFar += chunk.length;
    }

    // For replace mode: delete documents not present in backup ONLY if zero write failures in this collection
    if (options.mode === "replace" && !meta.noList && stat.failed === 0) {
      const keepIds = new Set(incomingDocs.map((d) => d._docId));
      const toDelete = Array.from(existingMap.keys()).filter((id) => !keepIds.has(id));
      for (let i = 0; i < toDelete.length; i += BATCH_SIZE) {
        const chunk = toDelete.slice(i, i + BATCH_SIZE);
        options.onProgress?.({
          phase: "deleting",
          currentCollection: meta.label,
          completed: processedSoFar,
          total: Math.max(1, totalDocsToProcess),
          message: `Membersihkan dokumen lama di ${meta.label}...`,
        });
        const batch = writeBatch(db);
        for (const id of chunk) {
          batch.delete(doc(db, colName, id));
        }
        try {
          await batch.commit();
          stat.deleted += chunk.length;
        } catch (err) {
          stat.errors.push(`Gagal menghapus sebagian dokumen lama: ${formatReadableError(err)}`);
        }
      }
    } else if (options.mode === "replace" && stat.failed > 0) {
      stat.errors.push(
        "Penghapusan dokumen lama dibatalkan otomatis karena ada data backup yang gagal ditulis."
      );
    }

    totalCreated += stat.created;
    totalUpdated += stat.updated;
    totalSkipped += stat.skipped;
    totalDeleted += stat.deleted;
    totalFailed += stat.failed;
    details.push(stat);
  }

  options.onProgress?.({
    phase: "done",
    currentCollection: "",
    completed: Math.max(1, totalDocsToProcess),
    total: Math.max(1, totalDocsToProcess),
    message: "Proses pemulihan database selesai.",
  });

  return {
    mode: options.mode,
    totalCreated,
    totalUpdated,
    totalSkipped,
    totalDeleted,
    totalFailed,
    details,
    completedAt: new Date().toISOString(),
  };
}
