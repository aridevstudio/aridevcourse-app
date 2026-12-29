import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { type Express, type Request, type Response } from "express";
import {
  createStudentSession,
  getOptionalStudent,
  hashPassword,
  requireAdmin,
  requireStudent,
  revokeStudentSession,
  verifyPassword,
  type AuthenticatedAdminRequest,
  type AuthenticatedStudentRequest,
} from "./auth.ts";
import { db } from "./db.ts";
import {
  cleanOptionalNumber,
  cleanString,
  cleanStringArray,
  detectProofMimeFromMagicBytes,
  isSafeHttpUrl,
  isSafeMediaUrl,
  resolveSafeUploadPath,
  safeJsonParse,
  slugify,
} from "./validation.ts";

const VALID_LEVELS = new Set(["Pemula", "Menengah", "Semua Level"]);
const VALID_ACCESS_STATUS = new Set(["aktif", "menunggu_konfirmasi", "dibatalkan"]);
const VALID_PAYMENT_METHODS = new Set(["Transfer Bank", "QRIS", "E-Wallet"]);
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const PROOF_DIR = path.resolve(process.cwd(), "data", "payment_proofs");
fs.mkdirSync(PROOF_DIR, { recursive: true });

interface PaymentBankAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

interface PaymentInfo {
  instructions: string;
  accounts: PaymentBankAccount[];
  qrisImageUrl: string;
  whatsappConfirmNote: string;
}

function getPaymentInfo(): PaymentInfo {
  const row = db
    .prepare("SELECT value_json FROM site_settings WHERE key = ?")
    .get("belajar_payment_info") as { value_json: string } | undefined;
  const raw = safeJsonParse<Partial<PaymentInfo>>(row?.value_json, {});
  const accounts = Array.isArray(raw.accounts)
    ? raw.accounts
        .map((a) => ({
          bankName: cleanString(a?.bankName, 80),
          accountNumber: cleanString(a?.accountNumber, 60),
          accountHolder: cleanString(a?.accountHolder, 120),
        }))
        .filter((a) => a.bankName && a.accountNumber)
        .slice(0, 10)
    : [];
  const qrisImageUrl =
    typeof raw.qrisImageUrl === "string" && isSafeMediaUrl(raw.qrisImageUrl)
      ? cleanString(raw.qrisImageUrl, 500)
      : "";
  return {
    instructions:
      cleanString(raw.instructions, 1500) ||
      "Transfer sesuai nominal tagihan, lalu upload bukti pembayaran di Dashboard Siswa untuk diverifikasi admin.",
    accounts,
    qrisImageUrl,
    whatsappConfirmNote: cleanString(raw.whatsappConfirmNote, 500),
  };
}

function generateInvoiceCode(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `INV-ARIDEV-${ymd}-${rand}`;
}

function createPaymentInvoice(enrollmentId: string, studentId: string, courseId: string, amount: number) {
  const id = `bpay-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  let invoiceCode = generateInvoiceCode();
  for (let i = 0; i < 4; i++) {
    const exists = db.prepare("SELECT id FROM belajar_payments WHERE invoice_code = ?").get(invoiceCode);
    if (!exists) break;
    invoiceCode = generateInvoiceCode();
  }
  db.prepare(
    `INSERT INTO belajar_payments (
      id, invoice_code, enrollment_id, student_id, course_id, amount,
      payment_method, sender_name, sender_bank, transfer_date, notes,
      proof_file, proof_mime, proof_original_name, status, rejection_reason,
      reviewed_by, reviewed_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'Transfer Bank', '', '', '', '', '', '', '', 'menunggu_pembayaran', '', NULL, NULL, ?, ?)`
  ).run(id, invoiceCode, enrollmentId, studentId, courseId, amount, now, now);
  return { id, invoiceCode };
}

function serializePayment(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    invoiceCode: String(row.invoice_code),
    enrollmentId: String(row.enrollment_id),
    studentId: String(row.student_id),
    studentName: row.student_name ? String(row.student_name) : "",
    studentEmail: row.student_email ? String(row.student_email) : "",
    studentPhone: row.student_phone ? String(row.student_phone) : "",
    courseId: String(row.course_id),
    courseTitle: row.course_title ? String(row.course_title) : "",
    courseSlug: row.course_slug ? String(row.course_slug) : "",
    courseThumbnail: row.course_thumbnail ? String(row.course_thumbnail) : "",
    amount: Number(row.amount ?? 0),
    paymentMethod: String(row.payment_method ?? "Transfer Bank"),
    senderName: String(row.sender_name ?? ""),
    senderBank: String(row.sender_bank ?? ""),
    transferDate: String(row.transfer_date ?? ""),
    notes: String(row.notes ?? ""),
    hasProof: Boolean(row.proof_file),
    proofMime: String(row.proof_mime ?? ""),
    proofOriginalName: String(row.proof_original_name ?? ""),
    status: String(row.status ?? "menunggu_pembayaran"),
    rejectionReason: String(row.rejection_reason ?? ""),
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function streamProofFile(row: Record<string, unknown>, res: Response): void {
  const proofFile = String(row.proof_file ?? "");
  if (!proofFile) {
    res.status(404).json({ error: "Bukti pembayaran belum diunggah." });
    return;
  }
  const safePath = resolveSafeUploadPath(PROOF_DIR, proofFile);
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: "Berkas bukti pembayaran tidak ditemukan." });
    return;
  }
  const mime = String(row.proof_mime || "application/octet-stream");
  res.setHeader("Content-Type", mime);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; img-src 'self'; object-src 'self'");
  res.setHeader("Cache-Control", "private, max-age=300");
  res.setHeader("Content-Disposition", "inline");
  res.sendFile(safePath);
}

interface LessonResource {
  title: string;
  url: string;
}

function sanitizeResources(raw: unknown): LessonResource[] {
  if (!Array.isArray(raw)) return [];
  const out: LessonResource[] = [];
  for (const item of raw.slice(0, 15)) {
    const obj = (item ?? {}) as Record<string, unknown>;
    const title = cleanString(obj.title, 120);
    const url = cleanString(obj.url, 500);
    if (title && url && isSafeHttpUrl(url)) {
      out.push({ title, url });
    }
  }
  return out;
}

function serializeCourse(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle ?? ""),
    description: String(row.description ?? ""),
    category: String(row.category ?? "Vibe Coding & AI"),
    level: String(row.level ?? "Pemula"),
    thumbnail: String(row.thumbnail ?? ""),
    trailerUrl: String(row.trailer_url ?? ""),
    price: Number(row.price ?? 0),
    totalDurationLabel: String(row.total_duration_label ?? ""),
    tools: safeJsonParse<string[]>(row.tools_json, []),
    outcomes: safeJsonParse<string[]>(row.outcomes_json, []),
    instructorId: row.instructor_id ? String(row.instructor_id) : "",
    instructorName: row.instructor_name ? String(row.instructor_name) : "",
    instructorRole: row.instructor_role ? String(row.instructor_role) : "",
    instructorPhoto: row.instructor_photo ? String(row.instructor_photo) : "",
    isFeatured: Number(row.is_featured) === 1,
    isPublished: Number(row.is_published) === 1,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function getCourseStats(courseId: string) {
  const chCount = Number(
    (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM belajar_chapters WHERE course_id = ?")
        .get(courseId) as { cnt: number }
    )?.cnt ?? 0
  );
  const lsRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt,
              SUM(CASE WHEN is_free_preview = 1 THEN 1 ELSE 0 END) AS preview_cnt
       FROM belajar_lessons WHERE course_id = ?`
    )
    .get(courseId) as { cnt: number; preview_cnt: number | null };
  const enrCount = Number(
    (
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM belajar_enrollments WHERE course_id = ? AND access_status = 'aktif'"
        )
        .get(courseId) as { cnt: number }
    )?.cnt ?? 0
  );
  return {
    chapterCount: chCount,
    lessonCount: Number(lsRow?.cnt ?? 0),
    previewCount: Number(lsRow?.preview_cnt ?? 0),
    studentCount: enrCount,
  };
}

function buildCurriculum(
  courseId: string,
  options: {
    hasFullAccess: boolean;
    studentId?: string | null;
  }
) {
  const chapters = db
    .prepare(
      "SELECT * FROM belajar_chapters WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC"
    )
    .all(courseId) as Record<string, unknown>[];

  const lessons = db
    .prepare(
      "SELECT * FROM belajar_lessons WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC"
    )
    .all(courseId) as Record<string, unknown>[];

  const progressMap = new Map<string, { isCompleted: boolean; note: string }>();
  if (options.studentId) {
    const pRows = db
      .prepare(
        "SELECT lesson_id, is_completed, note FROM belajar_progress WHERE student_id = ? AND course_id = ?"
      )
      .all(options.studentId, courseId) as {
      lesson_id: string;
      is_completed: number;
      note: string;
    }[];
    for (const p of pRows) {
      progressMap.set(p.lesson_id, {
        isCompleted: Number(p.is_completed) === 1,
        note: p.note ?? "",
      });
    }
  }

  return chapters.map((ch) => {
    const chId = String(ch.id);
    const chLessons = lessons
      .filter((l) => String(l.chapter_id) === chId)
      .map((l) => {
        const lId = String(l.id);
        const isFreePreview = Number(l.is_free_preview) === 1;
        const isUnlocked = options.hasFullAccess || isFreePreview;
        const prog = progressMap.get(lId);
        return {
          id: lId,
          chapterId: chId,
          title: String(l.title),
          summary: String(l.summary ?? ""),
          // Never expose protected videoUrl or resources unless free preview or active enrolled student
          videoUrl: isUnlocked ? String(l.video_url ?? "") : "",
          durationLabel: String(l.duration_label ?? "05:00"),
          durationSeconds: Number(l.duration_seconds ?? 0),
          isFreePreview,
          isUnlocked,
          resources: isUnlocked
            ? safeJsonParse<LessonResource[]>(l.resources_json, [])
            : [],
          sortOrder: Number(l.sort_order ?? 0),
          isCompleted: prog?.isCompleted ?? false,
          note: prog?.note ?? "",
        };
      });

    return {
      id: chId,
      courseId,
      title: String(ch.title),
      sortOrder: Number(ch.sort_order ?? 0),
      lessons: chLessons,
    };
  });
}

function getCourseWithMentorBySlug(slug: string) {
  return db
    .prepare(
      `SELECT c.*, m.name AS instructor_name, m.role AS instructor_role, m.photo AS instructor_photo
       FROM belajar_courses c
       LEFT JOIN mentors m ON m.id = c.instructor_id
       WHERE c.slug = ? AND c.is_published = 1`
    )
    .get(slug) as Record<string, unknown> | undefined;
}

function recomputeEnrollmentCompletion(studentId: string, courseId: string) {
  const totalLessons = Number(
    (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM belajar_lessons WHERE course_id = ?")
        .get(courseId) as { cnt: number }
    )?.cnt ?? 0
  );
  const completedLessons = Number(
    (
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM belajar_progress WHERE student_id = ? AND course_id = ? AND is_completed = 1"
        )
        .get(studentId, courseId) as { cnt: number }
    )?.cnt ?? 0
  );
  const percent =
    totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;

  let certificateCode = "";
  const enr = db
    .prepare(
      "SELECT id, access_status, certificate_code, completed_at FROM belajar_enrollments WHERE student_id = ? AND course_id = ?"
    )
    .get(studentId, courseId) as
    | { id: string; access_status: string; certificate_code: string; completed_at: string | null }
    | undefined;

  if (enr) {
    certificateCode = enr.certificate_code || "";
    const now = new Date().toISOString();
    if (
      enr.access_status === "aktif" &&
      totalLessons > 0 &&
      completedLessons >= totalLessons &&
      !certificateCode
    ) {
      const year = new Date().getFullYear();
      const code = crypto.randomBytes(3).toString("hex").toUpperCase();
      certificateCode = `ARIDEV-LMS-${year}-${code}`;
      db.prepare(
        "UPDATE belajar_enrollments SET certificate_code = ?, completed_at = ?, updated_at = ? WHERE id = ?"
      ).run(certificateCode, now, now, enr.id);
    }
  }

  return { totalLessons, completedLessons, percent, certificateCode };
}

export function getBelajarBackupData() {
  return {
    belajarCourses: db
      .prepare("SELECT * FROM belajar_courses ORDER BY sort_order ASC")
      .all()
      .map((r) => serializeCourse(r as Record<string, unknown>)),
    belajarChapters: db
      .prepare("SELECT * FROM belajar_chapters ORDER BY course_id ASC, sort_order ASC")
      .all()
      .map((r) => ({
        id: String(r.id),
        courseId: String(r.course_id),
        title: String(r.title),
        sortOrder: Number(r.sort_order),
      })),
    belajarLessons: db
      .prepare("SELECT * FROM belajar_lessons ORDER BY course_id ASC, sort_order ASC")
      .all()
      .map((r) => ({
        id: String(r.id),
        chapterId: String(r.chapter_id),
        courseId: String(r.course_id),
        title: String(r.title),
        summary: String(r.summary ?? ""),
        videoUrl: String(r.video_url ?? ""),
        durationLabel: String(r.duration_label ?? ""),
        isFreePreview: Number(r.is_free_preview) === 1,
        resources: safeJsonParse<LessonResource[]>(r.resources_json, []),
        sortOrder: Number(r.sort_order),
      })),
    belajarEnrollments: db
      .prepare("SELECT * FROM belajar_enrollments ORDER BY created_at DESC")
      .all()
      .map((r) => ({
        id: String(r.id),
        studentId: String(r.student_id),
        courseId: String(r.course_id),
        priceSnapshot: Number(r.price_snapshot),
        accessStatus: String(r.access_status),
        certificateCode: String(r.certificate_code ?? ""),
        createdAt: String(r.created_at),
      })),
    belajarPayments: db
      .prepare("SELECT * FROM belajar_payments ORDER BY created_at DESC")
      .all()
      .map((r) => serializePayment(r as Record<string, unknown>)),
  };
}

interface RegisterBelajarDeps {
  checkRateLimit: (key: string, maxRequests: number, windowMs: number) => boolean;
  getClientIp: (req: Request) => string;
}

export function registerBelajarRoutes(app: Express, deps: RegisterBelajarDeps): void {
  const { checkRateLimit, getClientIp } = deps;

  // ==================== PUBLIC CATALOG & COURSE DETAIL ====================

  app.get("/api/belajar/courses", (_req: Request, res: Response) => {
    try {
      const rows = db
        .prepare(
          `SELECT c.*, m.name AS instructor_name, m.role AS instructor_role, m.photo AS instructor_photo
           FROM belajar_courses c
           LEFT JOIN mentors m ON m.id = c.instructor_id
           WHERE c.is_published = 1
           ORDER BY c.is_featured DESC, c.sort_order ASC, c.created_at DESC`
        )
        .all() as Record<string, unknown>[];

      const items = rows.map((row) => {
        const course = serializeCourse(row);
        return { ...course, ...getCourseStats(course.id) };
      });

      res.json({ items });
    } catch {
      res.status(500).json({ error: "Gagal memuat katalog kelas video LMS." });
    }
  });

  app.get("/api/belajar/courses/:slug", (req: Request, res: Response) => {
    const slug = cleanString(req.params.slug, 140);
    const row = getCourseWithMentorBySlug(slug);
    if (!row) {
      res.status(404).json({ error: "Kelas video LMS tidak ditemukan." });
      return;
    }

    const course = serializeCourse(row);
    const student = getOptionalStudent(req);

    let enrollment: {
      id: string;
      accessStatus: string;
      priceSnapshot: number;
      lastLessonId: string;
      certificateCode: string;
      completedAt: string | null;
    } | null = null;

    if (student) {
      const enrRow = db
        .prepare(
          "SELECT * FROM belajar_enrollments WHERE student_id = ? AND course_id = ?"
        )
        .get(student.id, course.id) as Record<string, unknown> | undefined;
      if (enrRow) {
        enrollment = {
          id: String(enrRow.id),
          accessStatus: String(enrRow.access_status),
          priceSnapshot: Number(enrRow.price_snapshot ?? 0),
          lastLessonId: enrRow.last_lesson_id ? String(enrRow.last_lesson_id) : "",
          certificateCode: String(enrRow.certificate_code ?? ""),
          completedAt: enrRow.completed_at ? String(enrRow.completed_at) : null,
        };
      }
    }

    const hasFullAccess = enrollment?.accessStatus === "aktif";
    const chapters = buildCurriculum(course.id, {
      hasFullAccess,
      studentId: student?.id ?? null,
    });

    const stats = getCourseStats(course.id);
    const completedLessons = chapters.reduce(
      (sum, ch) => sum + ch.lessons.filter((l) => l.isCompleted).length,
      0
    );
    const progressPercent =
      stats.lessonCount > 0
        ? Math.min(100, Math.round((completedLessons / stats.lessonCount) * 100))
        : 0;

    res.json({
      item: {
        ...course,
        ...stats,
        chapters,
        enrollment,
        hasFullAccess,
        completedLessons,
        progressPercent,
      },
    });
  });

  // ==================== LESSON DISCUSSIONS (PUBLIC READ, AUTH WRITE) ====================

  app.get(
    "/api/belajar/courses/:slug/lessons/:lessonId/discussions",
    (req: Request, res: Response) => {
      const slug = cleanString(req.params.slug, 140);
      const lessonId = cleanString(req.params.lessonId, 120);
      const courseRow = getCourseWithMentorBySlug(slug);
      if (!courseRow) {
        res.status(404).json({ error: "Kelas tidak ditemukan." });
        return;
      }

      const items = db
        .prepare(
          `SELECT id, course_id, lesson_id, author_type, author_name, body, parent_id, created_at
           FROM belajar_discussions
           WHERE course_id = ? AND lesson_id = ?
           ORDER BY created_at ASC`
        )
        .all(String(courseRow.id), lessonId)
        .map((r) => ({
          id: String(r.id),
          courseId: String(r.course_id),
          lessonId: String(r.lesson_id),
          authorType: String(r.author_type),
          authorName: String(r.author_name),
          body: String(r.body),
          parentId: r.parent_id ? String(r.parent_id) : null,
          createdAt: String(r.created_at),
        }));

      res.json({ items });
    }
  );

  app.post(
    "/api/belajar/courses/:slug/lessons/:lessonId/discussions",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const ip = getClientIp(req);
      if (!checkRateLimit(`bjr-disc:${ip}`, 20, 10 * 60 * 1000)) {
        res.status(429).json({ error: "Terlalu banyak pesan diskusi. Tunggu sebentar." });
        return;
      }

      const slug = cleanString(req.params.slug, 140);
      const lessonId = cleanString(req.params.lessonId, 120);
      const bodyText = cleanString(req.body?.body, 1500);
      const parentId = cleanString(req.body?.parentId, 120) || null;

      if (bodyText.length < 3) {
        res.status(400).json({ error: "Pertanyaan atau komentar minimal 3 karakter." });
        return;
      }

      const courseRow = getCourseWithMentorBySlug(slug);
      if (!courseRow) {
        res.status(404).json({ error: "Kelas tidak ditemukan." });
        return;
      }
      const courseId = String(courseRow.id);

      const lessonRow = db
        .prepare(
          "SELECT id, is_free_preview FROM belajar_lessons WHERE id = ? AND course_id = ?"
        )
        .get(lessonId, courseId) as { id: string; is_free_preview: number } | undefined;
      if (!lessonRow) {
        res.status(404).json({ error: "Materi video tidak ditemukan." });
        return;
      }

      const enrolled = db
        .prepare(
          "SELECT id FROM belajar_enrollments WHERE student_id = ? AND course_id = ? AND access_status = 'aktif'"
        )
        .get(req.student!.id, courseId);

      if (!enrolled && Number(lessonRow.is_free_preview) !== 1) {
        res.status(403).json({
          error: "Diskusi materi terkunci hanya untuk siswa yang terdaftar aktif.",
        });
        return;
      }

      const id = `dsc-${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO belajar_discussions (
          id, course_id, lesson_id, author_type, author_name, student_id, body, parent_id, created_at
        ) VALUES (?, ?, ?, 'student', ?, ?, ?, ?, ?)`
      ).run(id, courseId, lessonId, req.student!.fullName, req.student!.id, bodyText, parentId, now);

      res.status(201).json({
        item: {
          id,
          courseId,
          lessonId,
          authorType: "student",
          authorName: req.student!.fullName,
          body: bodyText,
          parentId,
          createdAt: now,
        },
      });
    }
  );

  // ==================== STUDENT AUTH ====================

  app.post("/api/belajar/auth/register", (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`bjr-reg:${ip}`, 12, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Terlalu banyak pendaftaran. Coba beberapa menit lagi." });
      return;
    }

    const fullName = cleanString(req.body?.fullName, 120);
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const phone = cleanString(req.body?.phone, 40);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (fullName.length < 2) {
      res.status(400).json({ error: "Nama lengkap minimal 2 karakter." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Format email tidak valid." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Kata sandi minimal 8 karakter." });
      return;
    }

    const existing = db
      .prepare("SELECT id FROM belajar_students WHERE email = ?")
      .get(email);
    if (existing) {
      res.status(409).json({ error: "Email sudah terdaftar. Silakan masuk." });
      return;
    }

    const id = `bstu-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO belajar_students (id, full_name, email, phone, password_hash, auth_provider, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'password', ?, ?)`
    ).run(id, fullName, email, phone, passwordHash, now, now);

    const session = createStudentSession(id);
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      student: { id, fullName, email, phone, avatarUrl: "", authProvider: "password" },
    });
  });

  app.post("/api/belajar/auth/login", (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`bjr-login:${ip}`, 15, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Terlalu banyak percobaan login. Silakan tunggu sebentar." });
      return;
    }

    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      res.status(400).json({ error: "Email dan kata sandi wajib diisi." });
      return;
    }

    const student = db
      .prepare(
        "SELECT id, full_name, email, phone, avatar_url, auth_provider, is_active, password_hash FROM belajar_students WHERE email = ?"
      )
      .get(email) as
      | {
          id: string;
          full_name: string;
          email: string;
          phone: string;
          avatar_url: string;
          auth_provider: string;
          is_active: number;
          password_hash: string;
        }
      | undefined;

    if (!student || !verifyPassword(password, student.password_hash)) {
      res.status(401).json({ error: "Email atau kata sandi salah." });
      return;
    }

    if (Number(student.is_active ?? 1) !== 1) {
      res.status(403).json({
        error: "Akun Anda sedang dinonaktifkan oleh admin. Silakan hubungi tim ARIDEV.",
      });
      return;
    }

    const session = createStudentSession(student.id);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      student: {
        id: student.id,
        fullName: student.full_name,
        email: student.email,
        phone: student.phone ?? "",
        avatarUrl: student.avatar_url ?? "",
        authProvider: student.auth_provider ?? "password",
      },
    });
  });

  app.post("/api/belajar/auth/google", async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`bjr-google:${ip}`, 20, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Terlalu banyak percobaan masuk dengan Google." });
      return;
    }

    const accessToken =
      typeof req.body?.accessToken === "string" ? req.body.accessToken.trim() : "";
    if (!accessToken || accessToken.length < 20 || accessToken.length > 4096) {
      res.status(400).json({ error: "Token autentikasi Google tidak valid." });
      return;
    }

    let profile: {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    try {
      const gRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!gRes.ok) {
        res.status(401).json({
          error: "Verifikasi akun Google gagal atau sesi Google kedaluwarsa.",
        });
        return;
      }
      profile = (await gRes.json()) as typeof profile;
    } catch {
      res.status(502).json({
        error: "Tidak dapat menghubungi layanan verifikasi Google saat ini.",
      });
      return;
    }

    const googleSub = cleanString(profile.sub, 160);
    const email = cleanString(profile.email, 160).toLowerCase();
    const emailVerified = profile.email_verified === true;
    const rawName = cleanString(profile.name, 120);
    const fullName = rawName.length >= 2 ? rawName : email.split("@")[0] || "Siswa ARIDEV";
    const avatarUrl =
      typeof profile.picture === "string" && isSafeHttpUrl(profile.picture)
        ? cleanString(profile.picture, 500)
        : "";

    if (!googleSub || !email || !emailVerified) {
      res.status(401).json({
        error: "Email akun Google belum terverifikasi atau data tidak lengkap.",
      });
      return;
    }

    type StudentRow = {
      id: string;
      full_name: string;
      email: string;
      phone: string;
      avatar_url: string;
      auth_provider: string;
      is_active: number;
    };

    const now = new Date().toISOString();
    let studentRow = db
      .prepare(
        "SELECT id, full_name, email, phone, avatar_url, auth_provider, is_active FROM belajar_students WHERE google_sub = ?"
      )
      .get(googleSub) as StudentRow | undefined;

    if (!studentRow) {
      const byEmail = db
        .prepare(
          "SELECT id, full_name, email, phone, avatar_url, auth_provider, is_active FROM belajar_students WHERE email = ?"
        )
        .get(email) as StudentRow | undefined;

      if (byEmail) {
        if (Number(byEmail.is_active ?? 1) !== 1) {
          res.status(403).json({
            error: "Akun Anda sedang dinonaktifkan oleh admin. Silakan hubungi tim ARIDEV.",
          });
          return;
        }
        db.prepare(
          "UPDATE belajar_students SET google_sub = ?, avatar_url = ?, auth_provider = CASE WHEN auth_provider = 'password' THEN 'both' ELSE auth_provider END, updated_at = ? WHERE id = ?"
        ).run(googleSub, avatarUrl || byEmail.avatar_url || "", now, byEmail.id);
        studentRow = db
          .prepare(
            "SELECT id, full_name, email, phone, avatar_url, auth_provider, is_active FROM belajar_students WHERE id = ?"
          )
          .get(byEmail.id) as StudentRow | undefined;
      } else {
        const id = `bstu-${crypto.randomUUID()}`;
        // Unreachable random password hash for Google-only accounts
        const randomHash = hashPassword(crypto.randomBytes(32).toString("hex"));
        db.prepare(
          `INSERT INTO belajar_students (id, full_name, email, phone, password_hash, google_sub, avatar_url, auth_provider, is_active, created_at, updated_at)
           VALUES (?, ?, ?, '', ?, ?, ?, 'google', 1, ?, ?)`
        ).run(id, fullName, email, randomHash, googleSub, avatarUrl, now, now);
        studentRow = {
          id,
          full_name: fullName,
          email,
          phone: "",
          avatar_url: avatarUrl,
          auth_provider: "google",
          is_active: 1,
        };
      }
    } else {
      if (Number(studentRow.is_active ?? 1) !== 1) {
        res.status(403).json({
          error: "Akun Anda sedang dinonaktifkan oleh admin. Silakan hubungi tim ARIDEV.",
        });
        return;
      }
      if (avatarUrl && avatarUrl !== studentRow.avatar_url) {
        db.prepare("UPDATE belajar_students SET avatar_url = ?, updated_at = ? WHERE id = ?").run(
          avatarUrl,
          now,
          studentRow.id
        );
        studentRow.avatar_url = avatarUrl;
      }
    }

    const session = createStudentSession(studentRow!.id);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      student: {
        id: studentRow!.id,
        fullName: studentRow!.full_name,
        email: studentRow!.email,
        phone: studentRow!.phone ?? "",
        avatarUrl: studentRow!.avatar_url ?? "",
        authProvider: studentRow!.auth_provider ?? "google",
      },
    });
  });

  app.get(
    "/api/belajar/auth/me",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const s = req.student!;
      res.json({
        student: {
          id: s.id,
          fullName: s.fullName,
          email: s.email,
          phone: s.phone,
          avatarUrl: s.avatarUrl,
          authProvider: s.authProvider,
        },
      });
    }
  );

  app.patch(
    "/api/belajar/my/profile",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const fullName = cleanString(req.body?.fullName, 120);
      const phone = cleanString(req.body?.phone, 40);
      if (fullName.length < 2) {
        res.status(400).json({ error: "Nama lengkap minimal 2 karakter." });
        return;
      }
      const now = new Date().toISOString();
      db.prepare(
        "UPDATE belajar_students SET full_name = ?, phone = ?, updated_at = ? WHERE id = ?"
      ).run(fullName, phone, now, req.student!.id);
      res.json({
        student: {
          id: req.student!.id,
          fullName,
          email: req.student!.email,
          phone,
          avatarUrl: req.student!.avatarUrl,
          authProvider: req.student!.authProvider,
        },
      });
    }
  );

  app.post(
    "/api/belajar/auth/logout",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      if (req.student?.token) {
        revokeStudentSession(req.student.token);
      }
      res.json({ ok: true });
    }
  );

  // ==================== PUBLIC PAYMENT INFO ====================

  app.get("/api/belajar/payment-info", (_req: Request, res: Response) => {
    res.json({ item: getPaymentInfo() });
  });

  // ==================== STUDENT DASHBOARD & PROGRESS ====================

  app.get(
    "/api/belajar/my/enrollments",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const studentId = req.student!.id;
      const rows = db
        .prepare(
          `SELECT e.*, c.slug AS course_slug, c.title AS course_title,
                  c.category AS course_category, c.level AS course_level,
                  c.thumbnail AS course_thumbnail, c.total_duration_label,
                  m.name AS instructor_name
           FROM belajar_enrollments e
           JOIN belajar_courses c ON c.id = e.course_id
           LEFT JOIN mentors m ON m.id = c.instructor_id
           WHERE e.student_id = ?
           ORDER BY e.updated_at DESC`
        )
        .all(studentId) as Record<string, unknown>[];

      const items = rows.map((row) => {
        const courseId = String(row.course_id);
        const enrollmentId = String(row.id);
        const completion = recomputeEnrollmentCompletion(studentId, courseId);
        const latestPay = db
          .prepare(
            "SELECT id, invoice_code, status, rejection_reason FROM belajar_payments WHERE enrollment_id = ? ORDER BY created_at DESC LIMIT 1"
          )
          .get(enrollmentId) as
          | { id: string; invoice_code: string; status: string; rejection_reason: string }
          | undefined;

        return {
          id: enrollmentId,
          courseId,
          courseSlug: String(row.course_slug),
          courseTitle: String(row.course_title),
          courseCategory: String(row.course_category ?? ""),
          courseLevel: String(row.course_level ?? ""),
          courseThumbnail: String(row.course_thumbnail ?? ""),
          totalDurationLabel: String(row.total_duration_label ?? ""),
          instructorName: row.instructor_name ? String(row.instructor_name) : "",
          priceSnapshot: Number(row.price_snapshot ?? 0),
          accessStatus: String(row.access_status),
          lastLessonId: row.last_lesson_id ? String(row.last_lesson_id) : "",
          totalLessons: completion.totalLessons,
          completedLessons: completion.completedLessons,
          progressPercent: completion.percent,
          certificateCode: completion.certificateCode || String(row.certificate_code ?? ""),
          completedAt: row.completed_at ? String(row.completed_at) : null,
          createdAt: String(row.created_at),
          latestPaymentId: latestPay?.id ?? "",
          latestInvoiceCode: latestPay?.invoice_code ?? "",
          latestPaymentStatus: latestPay?.status ?? "",
          latestRejectionReason: latestPay?.rejection_reason ?? "",
        };
      });

      res.json({ items });
    }
  );

  app.post(
    "/api/belajar/my/enrollments",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const studentId = req.student!.id;
      const courseId = cleanString(req.body?.courseId, 120);

      const courseRow = db
        .prepare("SELECT * FROM belajar_courses WHERE id = ? AND is_published = 1")
        .get(courseId) as Record<string, unknown> | undefined;

      if (!courseRow) {
        res.status(404).json({ error: "Kelas video tidak ditemukan atau tidak aktif." });
        return;
      }

      const existing = db
        .prepare(
          "SELECT * FROM belajar_enrollments WHERE student_id = ? AND course_id = ?"
        )
        .get(studentId, courseId) as Record<string, unknown> | undefined;

      if (existing) {
        const existingId = String(existing.id);
        const existingStatus = String(existing.access_status);
        const existingPrice = Number(existing.price_snapshot ?? 0);
        let paymentId = "";
        let invoiceCode = "";
        if (existingStatus !== "aktif" && existingPrice > 0) {
          let payRow = db
            .prepare(
              "SELECT id, invoice_code FROM belajar_payments WHERE enrollment_id = ? ORDER BY created_at DESC LIMIT 1"
            )
            .get(existingId) as { id: string; invoice_code: string } | undefined;
          if (!payRow) {
            const created = createPaymentInvoice(existingId, studentId, courseId, existingPrice);
            payRow = { id: created.id, invoice_code: created.invoiceCode };
          }
          paymentId = payRow.id;
          invoiceCode = payRow.invoice_code;
        }
        res.json({
          id: existingId,
          accessStatus: existingStatus,
          priceSnapshot: existingPrice,
          paymentId,
          invoiceCode,
          message:
            existingStatus === "aktif"
              ? "Anda sudah terdaftar di kelas ini."
              : "Tagihan sudah dibuat. Silakan upload bukti pembayaran di Dashboard Siswa.",
        });
        return;
      }

      // Server-side authoritative pricing: free classes activate instantly; paid classes create a manual invoice
      const priceSnapshot = Number(courseRow.price ?? 0);
      const accessStatus = priceSnapshot <= 0 ? "aktif" : "menunggu_konfirmasi";
      const id = `benr-${crypto.randomUUID()}`;
      const now = new Date().toISOString();

      let paymentId = "";
      let invoiceCode = "";
      db.exec("BEGIN IMMEDIATE;");
      try {
        db.prepare(
          `INSERT INTO belajar_enrollments (
            id, student_id, course_id, price_snapshot, access_status,
            last_lesson_id, certificate_code, completed_at, admin_notes,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, '', '', NULL, '', ?, ?)`
        ).run(id, studentId, courseId, priceSnapshot, accessStatus, now, now);

        if (priceSnapshot > 0) {
          const inv = createPaymentInvoice(id, studentId, courseId, priceSnapshot);
          paymentId = inv.id;
          invoiceCode = inv.invoiceCode;
        }
        db.exec("COMMIT;");
      } catch {
        db.exec("ROLLBACK;");
        res.status(500).json({ error: "Gagal membuat pendaftaran kelas." });
        return;
      }

      res.status(201).json({
        id,
        courseTitle: String(courseRow.title),
        courseSlug: String(courseRow.slug),
        accessStatus,
        priceSnapshot,
        paymentId,
        invoiceCode,
        message:
          accessStatus === "aktif"
            ? "Berhasil bergabung! Seluruh materi video kelas ini siap dipelajari."
            : "Tagihan berhasil dibuat. Silakan transfer lalu upload bukti pembayaran di Dashboard Siswa agar admin memverifikasi akses Anda.",
      });
    }
  );

  // ==================== STUDENT PAYMENT HISTORY & PROOF UPLOAD ====================

  app.get(
    "/api/belajar/my/payments",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const studentId = req.student!.id;

      // Ensure legacy pending paid enrollments always have a payment invoice row
      const missingRows = db
        .prepare(
          `SELECT e.id, e.course_id, e.price_snapshot
           FROM belajar_enrollments e
           WHERE e.student_id = ?
             AND e.price_snapshot > 0
             AND NOT EXISTS (SELECT 1 FROM belajar_payments p WHERE p.enrollment_id = e.id)`
        )
        .all(studentId) as { id: string; course_id: string; price_snapshot: number }[];
      for (const m of missingRows) {
        createPaymentInvoice(m.id, studentId, m.course_id, Number(m.price_snapshot));
      }

      const rows = db
        .prepare(
          `SELECT p.*, c.title AS course_title, c.slug AS course_slug, c.thumbnail AS course_thumbnail
           FROM belajar_payments p
           JOIN belajar_courses c ON c.id = p.course_id
           WHERE p.student_id = ?
           ORDER BY p.created_at DESC`
        )
        .all(studentId) as Record<string, unknown>[];

      res.json({ items: rows.map(serializePayment) });
    }
  );

  app.post(
    "/api/belajar/my/payments/:id/proof",
    express.json({ limit: "10mb" }),
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const ip = getClientIp(req);
      if (!checkRateLimit(`bjr-proof:${ip}`, 20, 15 * 60 * 1000)) {
        res.status(429).json({ error: "Terlalu banyak percobaan unggah bukti. Coba sebentar lagi." });
        return;
      }

      const paymentId = cleanString(req.params.id, 120);
      const studentId = req.student!.id;

      const existing = db
        .prepare("SELECT * FROM belajar_payments WHERE id = ? AND student_id = ?")
        .get(paymentId, studentId) as Record<string, unknown> | undefined;

      if (!existing) {
        res.status(404).json({ error: "Tagihan pembayaran tidak ditemukan." });
        return;
      }

      if (String(existing.status) === "disetujui") {
        res.status(400).json({ error: "Pembayaran ini sudah disetujui admin." });
        return;
      }

      const paymentMethod = VALID_PAYMENT_METHODS.has(req.body?.paymentMethod)
        ? String(req.body.paymentMethod)
        : "Transfer Bank";
      const senderName = cleanString(req.body?.senderName, 120);
      const senderBank = cleanString(req.body?.senderBank, 80);
      const transferDate = cleanString(req.body?.transferDate, 30);
      const notes = cleanString(req.body?.notes, 500);
      const originalName = cleanString(req.body?.fileName, 160) || "bukti-pembayaran";
      const rawData = typeof req.body?.dataUrl === "string" ? req.body.dataUrl.trim() : "";

      if (senderName.length < 2) {
        res.status(400).json({ error: "Nama pengirim / pemilik rekening wajib diisi." });
        return;
      }

      const commaIdx = rawData.indexOf(",");
      const base64Payload = commaIdx >= 0 ? rawData.slice(commaIdx + 1) : rawData;
      if (!base64Payload) {
        res.status(400).json({ error: "Berkas bukti pembayaran wajib dilampirkan." });
        return;
      }

      let buffer: Buffer;
      try {
        buffer = Buffer.from(base64Payload, "base64");
      } catch {
        res.status(400).json({ error: "Format berkas tidak valid." });
        return;
      }

      if (buffer.length === 0 || buffer.length > MAX_PROOF_BYTES) {
        res.status(400).json({ error: "Ukuran bukti pembayaran maksimal 5 MB." });
        return;
      }

      const detected = detectProofMimeFromMagicBytes(buffer);
      if (!detected) {
        res.status(400).json({
          error: "Format berkas tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.",
        });
        return;
      }

      const newFileName = `proof-${crypto.randomUUID()}${detected.ext}`;
      const targetPath = resolveSafeUploadPath(PROOF_DIR, newFileName);
      if (!targetPath) {
        res.status(500).json({ error: "Gagal menentukan lokasi penyimpanan berkas." });
        return;
      }

      fs.writeFileSync(targetPath, buffer);

      const oldFile = String(existing.proof_file ?? "");
      if (oldFile) {
        const oldPath = resolveSafeUploadPath(PROOF_DIR, oldFile);
        if (oldPath && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // Non-fatal cleanup error
          }
        }
      }

      const now = new Date().toISOString();
      db.prepare(
        `UPDATE belajar_payments
         SET payment_method = ?, sender_name = ?, sender_bank = ?, transfer_date = ?,
             notes = ?, proof_file = ?, proof_mime = ?, proof_original_name = ?,
             status = 'menunggu_verifikasi', rejection_reason = '', updated_at = ?
         WHERE id = ? AND student_id = ?`
      ).run(
        paymentMethod,
        senderName,
        senderBank,
        transferDate,
        notes,
        newFileName,
        detected.mime,
        originalName.slice(0, 160),
        now,
        paymentId,
        studentId
      );

      const updated = db
        .prepare(
          `SELECT p.*, c.title AS course_title, c.slug AS course_slug, c.thumbnail AS course_thumbnail
           FROM belajar_payments p
           JOIN belajar_courses c ON c.id = p.course_id
           WHERE p.id = ?`
        )
        .get(paymentId) as Record<string, unknown>;

      res.json({
        item: serializePayment(updated),
        message: "Bukti pembayaran berhasil diunggah. Menunggu verifikasi admin.",
      });
    }
  );

  app.get(
    "/api/belajar/my/payments/:id/proof",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const paymentId = cleanString(req.params.id, 120);
      const row = db
        .prepare("SELECT proof_file, proof_mime FROM belajar_payments WHERE id = ? AND student_id = ?")
        .get(paymentId, req.student!.id) as Record<string, unknown> | undefined;
      if (!row) {
        res.status(404).json({ error: "Bukti pembayaran tidak ditemukan." });
        return;
      }
      streamProofFile(row, res);
    }
  );

  app.post(
    "/api/belajar/my/courses/:slug/lessons/:lessonId/complete",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const slug = cleanString(req.params.slug, 140);
      const lessonId = cleanString(req.params.lessonId, 120);
      const completed = Boolean(req.body?.completed);
      const studentId = req.student!.id;

      const courseRow = getCourseWithMentorBySlug(slug);
      if (!courseRow) {
        res.status(404).json({ error: "Kelas tidak ditemukan." });
        return;
      }
      const courseId = String(courseRow.id);

      const lessonRow = db
        .prepare("SELECT id, is_free_preview FROM belajar_lessons WHERE id = ? AND course_id = ?")
        .get(lessonId, courseId) as { id: string; is_free_preview: number } | undefined;
      if (!lessonRow) {
        res.status(404).json({ error: "Materi tidak ditemukan." });
        return;
      }

      if (lessonRow.is_free_preview !== 1) {
        const enrRow = db
          .prepare("SELECT access_status FROM belajar_enrollments WHERE student_id = ? AND course_id = ?")
          .get(studentId, courseId) as { access_status: string } | undefined;
        if (!enrRow || enrRow.access_status !== "aktif") {
          res.status(403).json({ error: "Akses materi ini memerlukan pendaftaran kelas yang aktif." });
          return;
        }
      }

      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO belajar_progress (id, student_id, course_id, lesson_id, is_completed, note, updated_at)
         VALUES (?, ?, ?, ?, ?, '', ?)
         ON CONFLICT(student_id, lesson_id) DO UPDATE SET
           is_completed = excluded.is_completed,
           updated_at = excluded.updated_at`
      ).run(`bprg-${crypto.randomUUID()}`, studentId, courseId, lessonId, completed ? 1 : 0, now);

      db.prepare(
        "UPDATE belajar_enrollments SET last_lesson_id = ?, updated_at = ? WHERE student_id = ? AND course_id = ?"
      ).run(lessonId, now, studentId, courseId);

      const completion = recomputeEnrollmentCompletion(studentId, courseId);
      res.json({
        ok: true,
        isCompleted: completed,
        ...completion,
      });
    }
  );

  app.post(
    "/api/belajar/my/courses/:slug/lessons/:lessonId/note",
    requireStudent,
    (req: AuthenticatedStudentRequest, res: Response) => {
      const slug = cleanString(req.params.slug, 140);
      const lessonId = cleanString(req.params.lessonId, 120);
      const note = cleanString(req.body?.note, 4000);
      const studentId = req.student!.id;

      const courseRow = getCourseWithMentorBySlug(slug);
      if (!courseRow) {
        res.status(404).json({ error: "Kelas tidak ditemukan." });
        return;
      }
      const courseId = String(courseRow.id);

      const lessonRow = db
        .prepare("SELECT id, is_free_preview FROM belajar_lessons WHERE id = ? AND course_id = ?")
        .get(lessonId, courseId) as { id: string; is_free_preview: number } | undefined;
      if (!lessonRow) {
        res.status(404).json({ error: "Materi tidak ditemukan." });
        return;
      }

      if (lessonRow.is_free_preview !== 1) {
        const enrRow = db
          .prepare("SELECT access_status FROM belajar_enrollments WHERE student_id = ? AND course_id = ?")
          .get(studentId, courseId) as { access_status: string } | undefined;
        if (!enrRow || enrRow.access_status !== "aktif") {
          res.status(403).json({ error: "Catatan materi terkunci hanya tersedia untuk peserta aktif." });
          return;
        }
      }

      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO belajar_progress (id, student_id, course_id, lesson_id, is_completed, note, updated_at)
         VALUES (?, ?, ?, ?, 0, ?, ?)
         ON CONFLICT(student_id, lesson_id) DO UPDATE SET
           note = excluded.note,
           updated_at = excluded.updated_at`
      ).run(`bprg-${crypto.randomUUID()}`, studentId, courseId, lessonId, note, now);

      res.json({ ok: true, note });
    }
  );

  // ==================== ADMIN BELAJAR LMS MANAGEMENT ====================

  app.get("/api/admin/belajar/courses", requireAdmin, (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT c.*, m.name AS instructor_name
         FROM belajar_courses c
         LEFT JOIN mentors m ON m.id = c.instructor_id
         ORDER BY c.sort_order ASC, c.created_at DESC`
      )
      .all() as Record<string, unknown>[];

    const items = rows.map((row) => {
      const course = serializeCourse(row);
      const chapters = buildCurriculum(course.id, { hasFullAccess: true });
      return {
        ...course,
        ...getCourseStats(course.id),
        chapters,
      };
    });

    res.json({ items });
  });

  app.post("/api/admin/belajar/courses", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: "Judul kelas video wajib diisi minimal 3 karakter." });
      return;
    }

    const thumbnail = cleanString(body.thumbnail, 500);
    const trailerUrl = cleanString(body.trailerUrl, 500);
    if ((thumbnail && !isSafeMediaUrl(thumbnail)) || (trailerUrl && !isSafeHttpUrl(trailerUrl))) {
      res.status(400).json({ error: "URL thumbnail atau trailer tidak valid." });
      return;
    }

    let slug = slugify(cleanString(body.slug, 120) || title) || `kelas-${Date.now()}`;
    const conflict = db.prepare("SELECT id FROM belajar_courses WHERE slug = ?").get(slug);
    if (conflict) slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;

    const id = `bcrs-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const level = VALID_LEVELS.has(body.level) ? String(body.level) : "Pemula";
    const price = Math.max(0, cleanOptionalNumber(body.price) ?? 0);

    db.prepare(
      `INSERT INTO belajar_courses (
        id, slug, title, subtitle, description, category, level, thumbnail,
        trailer_url, price, total_duration_label, tools_json, outcomes_json,
        instructor_id, is_featured, is_published, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      cleanString(body.subtitle, 220),
      cleanString(body.description, 3000),
      cleanString(body.category, 100) || "Vibe Coding & AI",
      level,
      thumbnail,
      trailerUrl,
      price,
      cleanString(body.totalDurationLabel, 60) || "2 Jam 30 Menit",
      JSON.stringify(cleanStringArray(body.tools, 20, 80)),
      JSON.stringify(cleanStringArray(body.outcomes, 20, 260)),
      cleanString(body.instructorId, 120) || null,
      body.isFeatured ? 1 : 0,
      body.isPublished === false ? 0 : 1,
      cleanOptionalNumber(body.sortOrder) ?? 10,
      now,
      now
    );

    const created = db
      .prepare(
        `SELECT c.*, m.name AS instructor_name FROM belajar_courses c LEFT JOIN mentors m ON m.id = c.instructor_id WHERE c.id = ?`
      )
      .get(id) as Record<string, unknown>;
    res.status(201).json({
      item: { ...serializeCourse(created), chapters: [], ...getCourseStats(id) },
    });
  });

  app.put("/api/admin/belajar/courses/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM belajar_courses WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: "Kelas video tidak ditemukan." });
      return;
    }

    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: "Judul kelas video wajib diisi." });
      return;
    }

    const thumbnail = cleanString(body.thumbnail, 500);
    const trailerUrl = cleanString(body.trailerUrl, 500);
    if ((thumbnail && !isSafeMediaUrl(thumbnail)) || (trailerUrl && !isSafeHttpUrl(trailerUrl))) {
      res.status(400).json({ error: "URL thumbnail atau trailer tidak valid." });
      return;
    }

    let slug = slugify(cleanString(body.slug, 120) || String(existing.slug));
    const conflict = db
      .prepare("SELECT id FROM belajar_courses WHERE slug = ? AND id != ?")
      .get(slug, id);
    if (conflict) slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;

    const level = VALID_LEVELS.has(body.level) ? String(body.level) : String(existing.level);
    const price = Math.max(0, cleanOptionalNumber(body.price) ?? Number(existing.price));
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE belajar_courses SET
        slug = ?, title = ?, subtitle = ?, description = ?, category = ?, level = ?,
        thumbnail = ?, trailer_url = ?, price = ?, total_duration_label = ?,
        tools_json = ?, outcomes_json = ?, instructor_id = ?, is_featured = ?,
        is_published = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      slug,
      title,
      cleanString(body.subtitle, 220),
      cleanString(body.description, 3000),
      cleanString(body.category, 100) || "Vibe Coding & AI",
      level,
      thumbnail,
      trailerUrl,
      price,
      cleanString(body.totalDurationLabel, 60) || "2 Jam 30 Menit",
      JSON.stringify(cleanStringArray(body.tools, 20, 80)),
      JSON.stringify(cleanStringArray(body.outcomes, 20, 260)),
      typeof body.instructorId === "string"
        ? cleanString(body.instructorId, 120) || null
        : existing.instructor_id
        ? String(existing.instructor_id)
        : null,
      body.isFeatured ? 1 : 0,
      body.isPublished === false ? 0 : 1,
      cleanOptionalNumber(body.sortOrder) ?? 10,
      now,
      id
    );

    const updated = db.prepare("SELECT * FROM belajar_courses WHERE id = ?").get(id);
    res.json({ item: serializeCourse(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/belajar/courses/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM belajar_courses WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Kelas video tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  app.put(
    "/api/admin/belajar/courses/:id/curriculum",
    requireAdmin,
    (req: Request, res: Response) => {
      const courseId = cleanString(req.params.id, 120);
      const exists = db.prepare("SELECT id FROM belajar_courses WHERE id = ?").get(courseId);
      if (!exists) {
        res.status(404).json({ error: "Kelas video tidak ditemukan." });
        return;
      }

      const rawChapters = Array.isArray(req.body?.chapters) ? req.body.chapters : [];
      const sanitizedChapters: {
        id: string;
        title: string;
        sortOrder: number;
        lessons: {
          id: string;
          title: string;
          summary: string;
          videoUrl: string;
          durationLabel: string;
          isFreePreview: boolean;
          resources: LessonResource[];
          sortOrder: number;
        }[];
      }[] = [];

      for (let ci = 0; ci < Math.min(rawChapters.length, 30); ci++) {
        const ch = (rawChapters[ci] ?? {}) as Record<string, unknown>;
        const chTitle = cleanString(ch.title, 180) || `Bab ${ci + 1}`;
        const chId =
          cleanString(ch.id, 120) && String(ch.id).startsWith("bch-")
            ? cleanString(ch.id, 120)
            : `bch-${crypto.randomUUID()}`;
        const rawLessons = Array.isArray(ch.lessons) ? ch.lessons : [];
        const lessons = [];

        for (let li = 0; li < Math.min(rawLessons.length, 50); li++) {
          const l = (rawLessons[li] ?? {}) as Record<string, unknown>;
          const videoUrl = cleanString(l.videoUrl, 500);
          if (videoUrl && !isSafeHttpUrl(videoUrl)) {
            res.status(400).json({
              error: `URL video pada Bab ${ci + 1} materi ${li + 1} harus diawali http:// atau https://.`,
            });
            return;
          }
          const lId =
            cleanString(l.id, 120) && String(l.id).startsWith("bls-")
              ? cleanString(l.id, 120)
              : `bls-${crypto.randomUUID()}`;
          lessons.push({
            id: lId,
            title: cleanString(l.title, 200) || `Materi ${li + 1}`,
            summary: cleanString(l.summary, 2000),
            videoUrl,
            durationLabel: cleanString(l.durationLabel, 30) || "08:00",
            isFreePreview: Boolean(l.isFreePreview),
            resources: sanitizeResources(l.resources),
            sortOrder: li + 1,
          });
        }

        sanitizedChapters.push({
          id: chId,
          title: chTitle,
          sortOrder: ci + 1,
          lessons,
        });
      }

      const now = new Date().toISOString();
      db.exec("BEGIN IMMEDIATE;");
      try {
        // Delete chapters/lessons removed by admin while preserving existing lesson IDs for student progress
        const keepChapterIds = new Set(sanitizedChapters.map((c) => c.id));
        const keepLessonIds = new Set(
          sanitizedChapters.flatMap((c) => c.lessons.map((l) => l.id))
        );

        const existingCh = db
          .prepare("SELECT id FROM belajar_chapters WHERE course_id = ?")
          .all(courseId) as { id: string }[];
        const existingLs = db
          .prepare("SELECT id FROM belajar_lessons WHERE course_id = ?")
          .all(courseId) as { id: string }[];

        for (const l of existingLs) {
          if (!keepLessonIds.has(l.id)) {
            db.prepare("DELETE FROM belajar_lessons WHERE id = ?").run(l.id);
          }
        }
        for (const c of existingCh) {
          if (!keepChapterIds.has(c.id)) {
            db.prepare("DELETE FROM belajar_chapters WHERE id = ?").run(c.id);
          }
        }

        const upsertCh = db.prepare(
          `INSERT INTO belajar_chapters (id, course_id, title, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET title = excluded.title, sort_order = excluded.sort_order, updated_at = excluded.updated_at`
        );
        const upsertLs = db.prepare(
          `INSERT INTO belajar_lessons (
             id, chapter_id, course_id, title, summary, video_url, duration_label,
             duration_seconds, is_free_preview, resources_json, sort_order, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             chapter_id = excluded.chapter_id,
             title = excluded.title,
             summary = excluded.summary,
             video_url = excluded.video_url,
             duration_label = excluded.duration_label,
             is_free_preview = excluded.is_free_preview,
             resources_json = excluded.resources_json,
             sort_order = excluded.sort_order,
             updated_at = excluded.updated_at`
        );

        for (const ch of sanitizedChapters) {
          upsertCh.run(ch.id, courseId, ch.title, ch.sortOrder, now, now);
          for (const l of ch.lessons) {
            upsertLs.run(
              l.id,
              ch.id,
              courseId,
              l.title,
              l.summary,
              l.videoUrl,
              l.durationLabel,
              l.isFreePreview ? 1 : 0,
              JSON.stringify(l.resources),
              l.sortOrder,
              now,
              now
            );
          }
        }
        db.exec("COMMIT;");
      } catch {
        db.exec("ROLLBACK;");
        res.status(500).json({ error: "Gagal menyimpan kurikulum video." });
        return;
      }

      res.json({
        chapters: buildCurriculum(courseId, { hasFullAccess: true }),
      });
    }
  );

  app.get("/api/admin/belajar/enrollments", requireAdmin, (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT e.*, s.full_name AS student_name, s.email AS student_email,
                s.phone AS student_phone, c.title AS course_title, c.slug AS course_slug
         FROM belajar_enrollments e
         JOIN belajar_students s ON s.id = e.student_id
         JOIN belajar_courses c ON c.id = e.course_id
         ORDER BY e.created_at DESC`
      )
      .all() as Record<string, unknown>[];

    const items = rows.map((row) => {
      const studentId = String(row.student_id);
      const courseId = String(row.course_id);
      const comp = recomputeEnrollmentCompletion(studentId, courseId);
      return {
        id: String(row.id),
        studentId,
        studentName: String(row.student_name),
        studentEmail: String(row.student_email),
        studentPhone: String(row.student_phone ?? ""),
        courseId,
        courseTitle: String(row.course_title),
        courseSlug: String(row.course_slug),
        priceSnapshot: Number(row.price_snapshot ?? 0),
        accessStatus: String(row.access_status),
        completedLessons: comp.completedLessons,
        totalLessons: comp.totalLessons,
        progressPercent: comp.percent,
        certificateCode: comp.certificateCode || String(row.certificate_code ?? ""),
        adminNotes: String(row.admin_notes ?? ""),
        createdAt: String(row.created_at),
      };
    });

    res.json({ items });
  });

  app.patch(
    "/api/admin/belajar/enrollments/:id",
    requireAdmin,
    (req: Request, res: Response) => {
      const id = cleanString(req.params.id, 120);
      const existing = db.prepare("SELECT * FROM belajar_enrollments WHERE id = ?").get(id) as
        | Record<string, unknown>
        | undefined;
      if (!existing) {
        res.status(404).json({ error: "Data akses siswa tidak ditemukan." });
        return;
      }

      const accessStatus = VALID_ACCESS_STATUS.has(req.body?.accessStatus)
        ? String(req.body.accessStatus)
        : String(existing.access_status);
      const adminNotes =
        typeof req.body?.adminNotes === "string"
          ? cleanString(req.body.adminNotes, 1000)
          : String(existing.admin_notes ?? "");
      const now = new Date().toISOString();

      db.prepare(
        "UPDATE belajar_enrollments SET access_status = ?, admin_notes = ?, updated_at = ? WHERE id = ?"
      ).run(accessStatus, adminNotes, now, id);

      res.json({ ok: true, accessStatus });
    }
  );

  app.get("/api/admin/belajar/discussions", requireAdmin, (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT d.*, c.title AS course_title, l.title AS lesson_title
         FROM belajar_discussions d
         JOIN belajar_courses c ON c.id = d.course_id
         LEFT JOIN belajar_lessons l ON l.id = d.lesson_id
         ORDER BY d.created_at DESC
         LIMIT 100`
      )
      .all() as Record<string, unknown>[];

    res.json({
      items: rows.map((r) => ({
        id: String(r.id),
        courseId: String(r.course_id),
        courseTitle: String(r.course_title),
        lessonId: String(r.lesson_id),
        lessonTitle: r.lesson_title ? String(r.lesson_title) : "",
        authorType: String(r.author_type),
        authorName: String(r.author_name),
        body: String(r.body),
        parentId: r.parent_id ? String(r.parent_id) : null,
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post(
    "/api/admin/belajar/discussions/reply",
    requireAdmin,
    (req: Request, res: Response) => {
      const courseId = cleanString(req.body?.courseId, 120);
      const lessonId = cleanString(req.body?.lessonId, 120);
      const parentId = cleanString(req.body?.parentId, 120) || null;
      const authorName = cleanString(req.body?.authorName, 120) || "Mentor ARIDEV";
      const bodyText = cleanString(req.body?.body, 1500);

      if (!courseId || !lessonId || bodyText.length < 2) {
        res.status(400).json({ error: "Balasan diskusi wajib diisi." });
        return;
      }

      const id = `dsc-${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO belajar_discussions (
          id, course_id, lesson_id, author_type, author_name, student_id, body, parent_id, created_at
        ) VALUES (?, ?, ?, 'mentor', ?, NULL, ?, ?, ?)`
      ).run(id, courseId, lessonId, authorName, bodyText, parentId, now);

      res.status(201).json({ ok: true, id });
    }
  );

  // ==================== ADMIN MANUAL PAYMENTS & APPROVAL ====================

  app.get("/api/admin/belajar/payments", requireAdmin, (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT p.*, s.full_name AS student_name, s.email AS student_email,
                s.phone AS student_phone, c.title AS course_title,
                c.slug AS course_slug, c.thumbnail AS course_thumbnail
         FROM belajar_payments p
         JOIN belajar_students s ON s.id = p.student_id
         JOIN belajar_courses c ON c.id = p.course_id
         ORDER BY
           CASE p.status
             WHEN 'menunggu_verifikasi' THEN 0
             WHEN 'menunggu_pembayaran' THEN 1
             WHEN 'ditolak' THEN 2
             ELSE 3
           END,
           p.updated_at DESC`
      )
      .all() as Record<string, unknown>[];

    res.json({ items: rows.map(serializePayment) });
  });

  app.get(
    "/api/admin/belajar/payments/:id/proof",
    requireAdmin,
    (req: Request, res: Response) => {
      const paymentId = cleanString(req.params.id, 120);
      const row = db
        .prepare("SELECT proof_file, proof_mime FROM belajar_payments WHERE id = ?")
        .get(paymentId) as Record<string, unknown> | undefined;
      if (!row) {
        res.status(404).json({ error: "Data pembayaran tidak ditemukan." });
        return;
      }
      streamProofFile(row, res);
    }
  );

  app.patch(
    "/api/admin/belajar/payments/:id/review",
    requireAdmin,
    (req: AuthenticatedAdminRequest, res: Response) => {
      const paymentId = cleanString(req.params.id, 120);
      const action = cleanString(req.body?.action, 20);
      const rejectionReason = cleanString(req.body?.rejectionReason, 500);

      if (action !== "approve" && action !== "reject") {
        res.status(400).json({ error: "Aksi verifikasi harus 'approve' atau 'reject'." });
        return;
      }

      const existing = db
        .prepare("SELECT * FROM belajar_payments WHERE id = ?")
        .get(paymentId) as Record<string, unknown> | undefined;
      if (!existing) {
        res.status(404).json({ error: "Data pembayaran tidak ditemukan." });
        return;
      }

      const now = new Date().toISOString();
      const reviewer = req.admin?.label || "Admin";
      const enrollmentId = String(existing.enrollment_id);

      db.exec("BEGIN IMMEDIATE;");
      try {
        if (action === "approve") {
          db.prepare(
            `UPDATE belajar_payments
             SET status = 'disetujui', rejection_reason = '', reviewed_by = ?, reviewed_at = ?, updated_at = ?
             WHERE id = ?`
          ).run(reviewer, now, now, paymentId);

          db.prepare(
            "UPDATE belajar_enrollments SET access_status = 'aktif', updated_at = ? WHERE id = ?"
          ).run(now, enrollmentId);
        } else {
          db.prepare(
            `UPDATE belajar_payments
             SET status = 'ditolak', rejection_reason = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
             WHERE id = ?`
          ).run(
            rejectionReason || "Bukti pembayaran belum valid atau nominal tidak sesuai.",
            reviewer,
            now,
            now,
            paymentId
          );

          db.prepare(
            "UPDATE belajar_enrollments SET access_status = 'menunggu_konfirmasi', updated_at = ? WHERE id = ? AND access_status != 'aktif'"
          ).run(now, enrollmentId);
        }
        db.exec("COMMIT;");
      } catch {
        db.exec("ROLLBACK;");
        res.status(500).json({ error: "Gagal memproses verifikasi pembayaran." });
        return;
      }

      res.json({
        ok: true,
        status: action === "approve" ? "disetujui" : "ditolak",
      });
    }
  );

  app.put("/api/admin/belajar/payment-info", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const qrisImageUrl = cleanString(body.qrisImageUrl, 500);
    if (qrisImageUrl && !isSafeMediaUrl(qrisImageUrl)) {
      res.status(400).json({ error: "URL gambar QRIS tidak valid." });
      return;
    }
    const rawAccounts = Array.isArray(body.accounts) ? body.accounts : [];
    const accounts: PaymentBankAccount[] = rawAccounts
      .map((a: Record<string, unknown>) => ({
        bankName: cleanString(a?.bankName, 80),
        accountNumber: cleanString(a?.accountNumber, 60),
        accountHolder: cleanString(a?.accountHolder, 120),
      }))
      .filter((a: PaymentBankAccount) => a.bankName && a.accountNumber)
      .slice(0, 10);

    const payload: PaymentInfo = {
      instructions: cleanString(body.instructions, 1500),
      accounts,
      qrisImageUrl,
      whatsappConfirmNote: cleanString(body.whatsappConfirmNote, 500),
    };
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_settings (key, value_json, updated_at)
       VALUES ('belajar_payment_info', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(payload), now);

    res.json({ item: payload });
  });

  // ==================== ADMIN USER MANAGEMENT ====================

  app.get("/api/admin/belajar/users", requireAdmin, (_req: Request, res: Response) => {
    const nowMs = Date.now();
    const rows = db
      .prepare(
        `SELECT s.id, s.full_name, s.email, s.phone, s.avatar_url, s.auth_provider,
                s.is_active, s.created_at, s.updated_at,
                (SELECT COUNT(*) FROM belajar_enrollments e WHERE e.student_id = s.id) AS enrolled_count,
                (SELECT COUNT(*) FROM belajar_enrollments e WHERE e.student_id = s.id AND e.access_status = 'aktif') AS active_class_count,
                (SELECT COUNT(*) FROM belajar_enrollments e WHERE e.student_id = s.id AND e.certificate_code != '') AS certificate_count,
                (SELECT COUNT(*) FROM belajar_payments p WHERE p.student_id = s.id AND p.status = 'menunggu_verifikasi') AS pending_payment_count,
                (SELECT COALESCE(SUM(p.amount), 0) FROM belajar_payments p WHERE p.student_id = s.id AND p.status = 'disetujui') AS total_paid_amount,
                (SELECT COUNT(*) FROM belajar_student_sessions ss WHERE ss.student_id = s.id AND ss.expires_at > ?) AS active_sessions
         FROM belajar_students s
         ORDER BY s.created_at DESC`
      )
      .all(nowMs) as Record<string, unknown>[];

    const items = rows.map((r) => ({
      id: String(r.id),
      fullName: String(r.full_name),
      email: String(r.email),
      phone: String(r.phone ?? ""),
      avatarUrl: String(r.avatar_url ?? ""),
      authProvider: String(r.auth_provider ?? "password"),
      isActive: Number(r.is_active ?? 1) === 1,
      enrolledCount: Number(r.enrolled_count ?? 0),
      activeClassCount: Number(r.active_class_count ?? 0),
      certificateCount: Number(r.certificate_count ?? 0),
      pendingPaymentCount: Number(r.pending_payment_count ?? 0),
      totalPaidAmount: Number(r.total_paid_amount ?? 0),
      activeSessions: Number(r.active_sessions ?? 0),
      createdAt: String(r.created_at ?? ""),
      updatedAt: String(r.updated_at ?? ""),
    }));

    res.json({ items });
  });

  app.get("/api/admin/belajar/users/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const row = db
      .prepare(
        `SELECT id, full_name, email, phone, avatar_url, auth_provider, is_active, created_at, updated_at
         FROM belajar_students WHERE id = ?`
      )
      .get(id) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: "Pengguna tidak ditemukan." });
      return;
    }

    const enrRows = db
      .prepare(
        `SELECT e.*, c.title AS course_title, c.slug AS course_slug, c.category AS course_category
         FROM belajar_enrollments e
         JOIN belajar_courses c ON c.id = e.course_id
         WHERE e.student_id = ?
         ORDER BY e.updated_at DESC`
      )
      .all(id) as Record<string, unknown>[];

    const enrollments = enrRows.map((e) => {
      const courseId = String(e.course_id);
      const comp = recomputeEnrollmentCompletion(id, courseId);
      return {
        id: String(e.id),
        courseId,
        courseTitle: String(e.course_title),
        courseSlug: String(e.course_slug),
        courseCategory: String(e.course_category ?? ""),
        priceSnapshot: Number(e.price_snapshot ?? 0),
        accessStatus: String(e.access_status),
        completedLessons: comp.completedLessons,
        totalLessons: comp.totalLessons,
        progressPercent: comp.percent,
        certificateCode: comp.certificateCode || String(e.certificate_code ?? ""),
        createdAt: String(e.created_at ?? ""),
      };
    });

    const payRows = db
      .prepare(
        `SELECT p.*, c.title AS course_title, c.slug AS course_slug
         FROM belajar_payments p
         JOIN belajar_courses c ON c.id = p.course_id
         WHERE p.student_id = ?
         ORDER BY p.created_at DESC`
      )
      .all(id) as Record<string, unknown>[];

    res.json({
      user: {
        id: String(row.id),
        fullName: String(row.full_name),
        email: String(row.email),
        phone: String(row.phone ?? ""),
        avatarUrl: String(row.avatar_url ?? ""),
        authProvider: String(row.auth_provider ?? "password"),
        isActive: Number(row.is_active ?? 1) === 1,
        createdAt: String(row.created_at ?? ""),
        updatedAt: String(row.updated_at ?? ""),
      },
      enrollments,
      payments: payRows.map(serializePayment),
    });
  });

  app.post("/api/admin/belajar/users", requireAdmin, (req: Request, res: Response) => {
    const fullName = cleanString(req.body?.fullName, 120);
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const phone = cleanString(req.body?.phone, 40);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const isActive = req.body?.isActive === false ? 0 : 1;

    if (fullName.length < 2) {
      res.status(400).json({ error: "Nama lengkap minimal 2 karakter." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Format email tidak valid." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Kata sandi minimal 8 karakter." });
      return;
    }

    const exists = db.prepare("SELECT id FROM belajar_students WHERE email = ?").get(email);
    if (exists) {
      res.status(409).json({ error: "Email sudah terdaftar pada pengguna lain." });
      return;
    }

    const id = `bstu-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO belajar_students (id, full_name, email, phone, password_hash, auth_provider, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'password', ?, ?, ?)`
    ).run(id, fullName, email, phone, passwordHash, isActive, now, now);

    res.status(201).json({
      item: {
        id,
        fullName,
        email,
        phone,
        avatarUrl: "",
        authProvider: "password",
        isActive: isActive === 1,
        createdAt: now,
        updatedAt: now,
      },
    });
  });

  app.patch("/api/admin/belajar/users/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db
      .prepare(
        "SELECT id, full_name, email, phone, avatar_url, auth_provider, is_active FROM belajar_students WHERE id = ?"
      )
      .get(id) as
      | {
          id: string;
          full_name: string;
          email: string;
          phone: string;
          avatar_url: string;
          auth_provider: string;
          is_active: number;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: "Pengguna tidak ditemukan." });
      return;
    }

    const fullName =
      typeof req.body?.fullName === "string"
        ? cleanString(req.body.fullName, 120)
        : existing.full_name;
    const phone =
      typeof req.body?.phone === "string"
        ? cleanString(req.body.phone, 40)
        : existing.phone ?? "";
    const isActive =
      typeof req.body?.isActive === "boolean"
        ? req.body.isActive
          ? 1
          : 0
        : Number(existing.is_active ?? 1);
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (fullName.length < 2) {
      res.status(400).json({ error: "Nama lengkap minimal 2 karakter." });
      return;
    }
    if (newPassword && newPassword.length < 8) {
      res.status(400).json({ error: "Kata sandi baru minimal 8 karakter." });
      return;
    }

    const now = new Date().toISOString();
    if (newPassword) {
      const nextHash = hashPassword(newPassword);
      db.prepare(
        `UPDATE belajar_students
         SET full_name = ?, phone = ?, is_active = ?, password_hash = ?,
             auth_provider = CASE WHEN auth_provider = 'google' THEN 'both' ELSE auth_provider END,
             updated_at = ?
         WHERE id = ?`
      ).run(fullName, phone, isActive, nextHash, now, id);
      // Force re-login on password reset
      db.prepare("DELETE FROM belajar_student_sessions WHERE student_id = ?").run(id);
    } else {
      db.prepare(
        "UPDATE belajar_students SET full_name = ?, phone = ?, is_active = ?, updated_at = ? WHERE id = ?"
      ).run(fullName, phone, isActive, now, id);
      if (isActive === 0) {
        // Immediately revoke active sessions for suspended accounts
        db.prepare("DELETE FROM belajar_student_sessions WHERE student_id = ?").run(id);
      }
    }

    res.json({
      ok: true,
      user: {
        id,
        fullName,
        email: existing.email,
        phone,
        avatarUrl: existing.avatar_url ?? "",
        authProvider:
          newPassword && existing.auth_provider === "google"
            ? "both"
            : existing.auth_provider ?? "password",
        isActive: isActive === 1,
      },
    });
  });

  app.post(
    "/api/admin/belajar/users/:id/enroll",
    requireAdmin,
    (req: Request, res: Response) => {
      const studentId = cleanString(req.params.id, 120);
      const courseId = cleanString(req.body?.courseId, 120);

      const userExists = db.prepare("SELECT id FROM belajar_students WHERE id = ?").get(studentId);
      if (!userExists) {
        res.status(404).json({ error: "Pengguna tidak ditemukan." });
        return;
      }

      const courseRow = db
        .prepare("SELECT id, title, price FROM belajar_courses WHERE id = ?")
        .get(courseId) as { id: string; title: string; price: number } | undefined;
      if (!courseRow) {
        res.status(404).json({ error: "Kelas video tidak ditemukan." });
        return;
      }

      const now = new Date().toISOString();
      const existingEnr = db
        .prepare("SELECT id FROM belajar_enrollments WHERE student_id = ? AND course_id = ?")
        .get(studentId, courseId) as { id: string } | undefined;

      if (existingEnr) {
        db.prepare(
          "UPDATE belajar_enrollments SET access_status = 'aktif', admin_notes = 'Diaktifkan langsung oleh admin', updated_at = ? WHERE id = ?"
        ).run(now, existingEnr.id);
      } else {
        db.prepare(
          `INSERT INTO belajar_enrollments (
            id, student_id, course_id, price_snapshot, access_status,
            last_lesson_id, certificate_code, completed_at, admin_notes,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, 'aktif', '', '', NULL, 'Akses diberikan oleh admin', ?, ?)`
        ).run(`benr-${crypto.randomUUID()}`, studentId, courseId, Number(courseRow.price ?? 0), now, now);
      }

      res.status(201).json({ ok: true, courseTitle: courseRow.title });
    }
  );

  app.delete("/api/admin/belajar/users/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT id FROM belajar_students WHERE id = ?").get(id);
    if (!existing) {
      res.status(404).json({ error: "Pengguna tidak ditemukan." });
      return;
    }

    // Safely delete any private payment proof files belonging to this user
    const proofs = db
      .prepare("SELECT proof_file FROM belajar_payments WHERE student_id = ? AND proof_file != ''")
      .all(id) as { proof_file: string }[];
    for (const p of proofs) {
      const safePath = resolveSafeUploadPath(PROOF_DIR, p.proof_file);
      if (safePath && fs.existsSync(safePath)) {
        try {
          fs.unlinkSync(safePath);
        } catch {
          // Non-fatal file cleanup
        }
      }
    }

    db.prepare("DELETE FROM belajar_students WHERE id = ?").run(id);
    res.json({ ok: true });
  });
}
