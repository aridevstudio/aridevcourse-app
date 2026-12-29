import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import dotenv from "dotenv";
import express, { type Request, type Response } from "express";
import {
  countAdmins,
  createSession,
  hasEnvAdminPassword,
  hashPassword,
  requireAdmin,
  revokeSession,
  verifyEnvPasscode,
  verifyPassword,
  type AuthenticatedAdminRequest,
} from "./server/auth.ts";
import { DB_PATH, db, initDatabase } from "./server/db.ts";
import { getBelajarBackupData, registerBelajarRoutes } from "./server/belajarRoutes.ts";
import {
  cleanOptionalNumber,
  cleanString,
  cleanStringArray,
  detectImageMimeFromMagicBytes,
  isSafeHttpUrl,
  isSafeMediaUrl,
  resolveSafeUploadPath,
  safeJsonParse,
  slugify,
} from "./server/validation.ts";

dotenv.config();
initDatabase();

const UPLOAD_DIR = path.resolve(process.cwd(), "public", "assets", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// Bounded in-memory rate limiter for auth & public form submissions
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_LIMIT_KEYS = 5000;

function pruneRateLimitStore(now: number): void {
  for (const [k, v] of rateLimitStore) {
    if (v.resetAt < now) {
      rateLimitStore.delete(k);
    }
  }
  if (rateLimitStore.size > MAX_RATE_LIMIT_KEYS) {
    const excess = rateLimitStore.size - MAX_RATE_LIMIT_KEYS;
    let removed = 0;
    for (const k of rateLimitStore.keys()) {
      rateLimitStore.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateLimitStore.size >= MAX_RATE_LIMIT_KEYS) {
    pruneRateLimitStore(now);
  }
  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt < now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  if (process.env.TRUST_PROXY === "true") {
    const forwarded = req.headers["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) {
      const candidate = forwarded.split(",")[0].trim();
      if (net.isIP(candidate) > 0) {
        return candidate;
      }
    }
  }
  return req.socket.remoteAddress || "unknown";
}

function serializeCourse(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    categorySlug: String(row.category_slug),
    pathType: String(row.path_type) === "soft-skills" ? "soft-skills" : "hard-skills",
    description: String(row.description),
    longDescription: String(row.long_description),
    thumbnail: String(row.thumbnail ?? ""),
    visualAccent: String(row.visual_accent ?? "blue"),
    level: String(row.level),
    levelLabelId: String(row.level_label_id),
    duration: String(row.duration),
    format: safeJsonParse<string[]>(row.format_json, ["Online"]),
    price: row.price === null || row.price === undefined ? undefined : Number(row.price),
    learningOutcomes: safeJsonParse<string[]>(row.learning_outcomes_json, []),
    skillsGained: safeJsonParse<string[]>(row.skills_gained_json, []),
    curriculum: safeJsonParse<{ title: string; description: string }[]>(row.curriculum_json, []),
    targetParticipants: safeJsonParse<string[]>(row.target_participants_json, []),
    prerequisites: safeJsonParse<string[]>(row.prerequisites_json, []),
    faqs: safeJsonParse<{ question: string; answer: string }[]>(row.faqs_json, []),
    instructorId: row.instructor_id ? String(row.instructor_id) : undefined,
    isFeatured: Number(row.is_featured) === 1,
    isPublished: Number(row.is_published) === 1,
    isSampleCurriculum: Number(row.is_sample_curriculum) === 1,
    seo: {
      title: String(row.seo_title ?? ""),
      description: String(row.seo_description ?? ""),
    },
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function serializeDocumentation(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category),
    location: String(row.location),
    dateLabel: String(row.date_label),
    caption: String(row.caption),
    image: String(row.image),
    webSrc: row.web_src ? String(row.web_src) : undefined,
    orientation: row.orientation === "portrait" ? "portrait" : "landscape",
    objectPosition: row.object_position ? String(row.object_position) : undefined,
    alt: String(row.alt),
    eventSlug: row.event_slug ? String(row.event_slug) : undefined,
    isFeatured: Number(row.is_featured) === 1,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function serializeEvent(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category),
    description: String(row.description),
    longDescription: String(row.long_description),
    poster: String(row.poster ?? ""),
    posterWebSrc: row.poster_web_src ? String(row.poster_web_src) : undefined,
    posterFit:
      row.poster_fit === "cover" || row.poster_fit === "contain"
        ? String(row.poster_fit)
        : undefined,
    posterPosition: row.poster_position ? String(row.poster_position) : undefined,
    eventDate: String(row.event_date),
    startTime: row.start_time ? String(row.start_time) : undefined,
    endTime: row.end_time ? String(row.end_time) : undefined,
    location: String(row.location),
    format: String(row.format),
    registrationDeadline: row.registration_deadline
      ? String(row.registration_deadline)
      : undefined,
    registrationUrl: row.registration_url ? String(row.registration_url) : undefined,
    meetingUrl: row.meeting_url ? String(row.meeting_url) : undefined,
    requirements: safeJsonParse<string[]>(row.requirements_json, []),
    agenda: safeJsonParse<{ time: string; topic: string; description: string }[]>(
      row.agenda_json,
      []
    ),
    status: String(row.status),
    speaker: row.speaker ? String(row.speaker) : undefined,
    collaborators: row.collaborators ? String(row.collaborators) : undefined,
    galleryPhotos: safeJsonParse<
      { src: string; webSrc?: string; alt: string; caption: string; orientation?: string }[]
    >(row.gallery_photos_json, []),
    isPublished: Number(row.is_published) === 1,
    isSampleEvent: Number(row.is_sample_event) === 1,
    seo: {
      title: String(row.seo_title ?? ""),
      description: String(row.seo_description ?? ""),
    },
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function serializeMentor(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    role: String(row.role),
    industryBackground: String(row.industry_background),
    experienceLabel: String(row.experience_label),
    photo: String(row.photo),
    photoPosition: row.photo_position ? String(row.photo_position) : undefined,
    bio: String(row.bio),
    experienceHighlights: safeJsonParse<string[]>(row.experience_highlights_json, []),
    credentialsTitle: row.credentials_title ? String(row.credentials_title) : undefined,
    certifications: safeJsonParse<string[]>(row.certifications_json, []),
    specialties: safeJsonParse<string[]>(row.specialties_json, []),
    portfolioUrl: row.portfolio_url ? String(row.portfolio_url) : undefined,
    isVerified: Number(row.is_verified) === 1,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function serializeFaq(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    question: String(row.question),
    answer: String(row.answer),
    sortOrder: Number(row.sort_order ?? 0),
    isPublished: Number(row.is_published) === 1,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function serializeInquiry(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : "",
    interest: String(row.interest),
    format: String(row.format),
    message: String(row.message),
    status: String(row.status),
    adminNotes: String(row.admin_notes ?? ""),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

function getSettingsObject(): Record<string, unknown> {
  const row = db
    .prepare("SELECT value_json FROM site_settings WHERE key = ?")
    .get("company_profile") as { value_json: string } | undefined;
  return safeJsonParse<Record<string, unknown>>(row?.value_json, {});
}

function sanitizeCurriculum(raw: unknown): { title: string; description: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return {
        title: cleanString(obj.title, 200),
        description: cleanString(obj.description, 1000),
      };
    })
    .filter((item) => item.title.length > 0)
    .slice(0, 30);
}

function sanitizeCourseFaqs(raw: unknown): { question: string; answer: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return {
        question: cleanString(obj.question, 300),
        answer: cleanString(obj.answer, 1500),
      };
    })
    .filter((item) => item.question.length > 0 && item.answer.length > 0)
    .slice(0, 20);
}

function sanitizeAgenda(
  raw: unknown
): { time: string; topic: string; description: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return {
        time: cleanString(obj.time, 80),
        topic: cleanString(obj.topic, 200),
        description: cleanString(obj.description, 800),
      };
    })
    .filter((item) => item.topic.length > 0)
    .slice(0, 30);
}

function sanitizeGalleryPhotos(
  raw: unknown,
  fallbackTitle: string
): { src: string; webSrc: string; alt: string; caption: string; orientation: "landscape" | "portrait" }[] {
  if (!Array.isArray(raw)) return [];
  const out: {
    src: string;
    webSrc: string;
    alt: string;
    caption: string;
    orientation: "landscape" | "portrait";
  }[] = [];
  for (const item of raw.slice(0, 30)) {
    const obj = (item ?? {}) as Record<string, unknown>;
    const src = cleanString(obj.src, 500);
    if (!src || !isSafeMediaUrl(src)) continue;
    const rawWebSrc = cleanString(obj.webSrc, 500);
    const webSrc = rawWebSrc && isSafeMediaUrl(rawWebSrc) ? rawWebSrc : src;
    out.push({
      src,
      webSrc,
      alt: cleanString(obj.alt, 300) || fallbackTitle,
      caption: cleanString(obj.caption, 500),
      orientation: obj.orientation === "portrait" ? "portrait" : "landscape",
    });
  }
  return out;
}

const VALID_LEARNING_FORMATS = new Set(["Online", "Offline", "Hybrid"]);
const VALID_LEVELS = new Set(["Beginner", "Intermediate", "Advanced"]);
const VALID_EVENT_STATUS = new Set(["upcoming", "open", "closed", "completed"]);
const VALID_INQUIRY_STATUS = new Set(["baru", "diproses", "selesai"]);
const VALID_GALLERY_CATEGORIES = new Set([
  "Portofolio Seminar UI/UX",
  "Kelas Tatap Muka",
  "Workshop & Seminar",
  "Mentoring",
  "Karya & Kolaborasi",
]);

function normalizeFormats(raw: unknown): string[] {
  if (!Array.isArray(raw)) return ["Online"];
  const filtered = raw
    .map((item) => cleanString(item, 30))
    .filter((item) => VALID_LEARNING_FORMATS.has(item));
  return filtered.length > 0 ? Array.from(new Set(filtered)) : ["Online"];
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    if (IS_PROD) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });

  const defaultJsonParser = express.json({ limit: "1mb" });
  app.use((req, res, next) => {
    if (
      req.path === "/api/admin/uploads" ||
      /^\/api\/belajar\/my\/payments\/[^/]+\/proof$/.test(req.path)
    ) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  // Serve uploaded images safely
  app.use(
    "/assets/uploads",
    express.static(UPLOAD_DIR, {
      fallthrough: true,
      dotfiles: "deny",
      maxAge: "7d",
      setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Security-Policy", "default-src 'none'; img-src 'self'");
      },
    })
  );

  // ==================== PUBLIC API ====================

  app.get("/api/public/bootstrap", (_req: Request, res: Response) => {
    try {
      const courses = db
        .prepare(
          "SELECT * FROM courses WHERE is_published = 1 ORDER BY is_featured DESC, created_at ASC"
        )
        .all()
        .map((row) => serializeCourse(row as Record<string, unknown>));

      const documentation = db
        .prepare(
          "SELECT * FROM documentation ORDER BY sort_order ASC, created_at DESC"
        )
        .all()
        .map((row) => serializeDocumentation(row as Record<string, unknown>));

      const events = db
        .prepare(
          "SELECT * FROM events WHERE is_published = 1 ORDER BY event_date DESC, created_at DESC"
        )
        .all()
        .map((row) => serializeEvent(row as Record<string, unknown>));

      const mentors = db
        .prepare(
          "SELECT * FROM mentors WHERE is_verified = 1 ORDER BY sort_order ASC, created_at ASC"
        )
        .all()
        .map((row) => serializeMentor(row as Record<string, unknown>));

      const faqs = db
        .prepare(
          "SELECT * FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC, created_at ASC"
        )
        .all()
        .map((row) => serializeFaq(row as Record<string, unknown>));

      const settings = getSettingsObject();

      res.json({ courses, documentation, events, mentors, faqs, settings });
    } catch {
      res.status(500).json({ error: "Gagal memuat data publik dari basis data." });
    }
  });

  app.post("/api/public/inquiries", (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`inquiry:${ip}`, 12, 15 * 60 * 1000)) {
      res.status(429).json({
        error: "Terlalu banyak pengiriman pesan. Silakan tunggu beberapa menit lalu coba lagi.",
      });
      return;
    }

    const fullName = cleanString(req.body?.fullName, 120);
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const phone = cleanString(req.body?.phone, 40);
    const interest = cleanString(req.body?.interest, 160) || "Konsultasi Umum";
    const format = cleanString(req.body?.format, 60) || "Online";
    const message = cleanString(req.body?.message, 3000);

    if (fullName.length < 2) {
      res.status(400).json({ error: "Nama lengkap wajib diisi minimal 2 karakter." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Format alamat email tidak valid." });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: "Pesan wajib diisi minimal 10 karakter." });
      return;
    }

    const now = new Date().toISOString();
    const id = `inq-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO inquiries (
        id, full_name, email, phone, interest, format, message, status, admin_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'baru', '', ?, ?)`
    ).run(id, fullName, email, phone || null, interest, format, message, now, now);

    res.status(201).json({ id, message: "Pesan konsultasi berhasil disimpan." });
  });

  // ==================== ADMIN AUTH API ====================

  app.get("/api/admin/auth/status", (_req: Request, res: Response) => {
    const envPasswordEnabled = hasEnvAdminPassword();
    const adminCount = countAdmins();
    res.json({
      needsSetup: !envPasswordEnabled && adminCount === 0,
      envPasswordEnabled,
    });
  });

  app.post("/api/admin/auth/setup", (req: Request, res: Response) => {
    if (hasEnvAdminPassword() || countAdmins() > 0) {
      res.status(403).json({
        error: "Akun admin sudah dikonfigurasi. Silakan masuk menggunakan kata sandi yang terdaftar.",
      });
      return;
    }

    const username = slugify(cleanString(req.body?.username, 60)) || "admin";
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Masukkan alamat email admin yang valid." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Kata sandi admin minimal 8 karakter." });
      return;
    }

    const now = new Date().toISOString();
    const adminId = `adm-${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);

    // Atomic check inside transaction prevents concurrent double-claim
    db.exec("BEGIN IMMEDIATE;");
    try {
      if (countAdmins() > 0) {
        db.exec("ROLLBACK;");
        res.status(403).json({ error: "Akun admin sudah diklaim sebelumnya." });
        return;
      }
      db.prepare(
        `INSERT INTO admins (id, username, email, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(adminId, username, email, passwordHash, now, now);
      db.exec("COMMIT;");
    } catch {
      db.exec("ROLLBACK;");
      res.status(500).json({ error: "Gagal menyimpan akun admin." });
      return;
    }

    const session = createSession(adminId, username);
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      admin: { id: adminId, label: username, email },
    });
  });

  app.post("/api/admin/auth/login", (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({
        error: "Terlalu banyak percobaan masuk. Coba kembali dalam beberapa menit.",
      });
      return;
    }

    const identifier = cleanString(req.body?.identifier, 160).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (identifier && !checkRateLimit(`login-id:${identifier}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({
        error: "Terlalu banyak percobaan masuk untuk akun ini. Coba kembali dalam beberapa menit.",
      });
      return;
    }

    if (!password) {
      res.status(400).json({ error: "Kata sandi wajib diisi." });
      return;
    }

    // 1. Check configured ADMIN_PASSWORD environment override
    if (hasEnvAdminPassword() && verifyEnvPasscode(password)) {
      const label = identifier || "Administrator";
      const session = createSession("env-admin", label);
      res.json({
        token: session.token,
        expiresAt: session.expiresAt,
        admin: { id: "env-admin", label },
      });
      return;
    }

    if (!identifier) {
      res.status(400).json({ error: "Username atau email admin wajib diisi." });
      return;
    }

    // 2. Check database-stored admin account(s)
    const admins = db
      .prepare("SELECT id, username, email, password_hash FROM admins")
      .all() as { id: string; username: string; email: string; password_hash: string }[];

    const matchedAdmin = admins.find((row) => {
      return (
        row.username.toLowerCase() === identifier ||
        row.email.toLowerCase() === identifier
      );
    });

    if (!matchedAdmin || !verifyPassword(password, matchedAdmin.password_hash)) {
      res.status(401).json({ error: "Username/email atau kata sandi admin salah." });
      return;
    }

    const session = createSession(matchedAdmin.id, matchedAdmin.username);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      admin: {
        id: matchedAdmin.id,
        label: matchedAdmin.username,
        email: matchedAdmin.email,
      },
    });
  });

  app.post("/api/admin/auth/logout", requireAdmin, (req: AuthenticatedAdminRequest, res: Response) => {
    if (req.admin?.token) {
      revokeSession(req.admin.token);
    }
    res.json({ ok: true });
  });

  app.get("/api/admin/auth/me", requireAdmin, (req: AuthenticatedAdminRequest, res: Response) => {
    res.json({
      id: req.admin?.id,
      label: req.admin?.label,
    });
  });

  // ==================== ADMIN OVERVIEW & UPLOAD ====================

  app.get("/api/admin/overview", requireAdmin, (_req: Request, res: Response) => {
    const courseCount = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM courses").get() as { cnt: number }).cnt
    );
    const publishedCourses = Number(
      (
        db
          .prepare("SELECT COUNT(*) AS cnt FROM courses WHERE is_published = 1")
          .get() as { cnt: number }
      ).cnt
    );
    const documentationCount = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM documentation").get() as { cnt: number }).cnt
    );
    const eventCount = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM events").get() as { cnt: number }).cnt
    );
    const mentorCount = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM mentors").get() as { cnt: number }).cnt
    );
    const faqCount = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM faqs").get() as { cnt: number }).cnt
    );
    const newInquiries = Number(
      (
        db
          .prepare("SELECT COUNT(*) AS cnt FROM inquiries WHERE status = 'baru'")
          .get() as { cnt: number }
      ).cnt
    );
    const totalInquiries = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM inquiries").get() as { cnt: number }).cnt
    );
    const totalUsers = Number(
      (db.prepare("SELECT COUNT(*) AS cnt FROM belajar_students").get() as { cnt: number }).cnt
    );
    const pendingPayments = Number(
      (
        db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM belajar_payments WHERE status = 'menunggu_verifikasi'"
          )
          .get() as { cnt: number }
      ).cnt
    );

    const recentInquiries = db
      .prepare("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 5")
      .all()
      .map((row) => serializeInquiry(row as Record<string, unknown>));

    let dbSizeBytes = 0;
    try {
      dbSizeBytes = fs.statSync(DB_PATH).size;
    } catch {
      dbSizeBytes = 0;
    }

    res.json({
      stats: {
        courses: courseCount,
        publishedCourses,
        documentation: documentationCount,
        events: eventCount,
        mentors: mentorCount,
        faqs: faqCount,
        inquiries: totalInquiries,
        newInquiries,
        users: totalUsers,
        pendingPayments,
      },
      recentInquiries,
      database: {
        engine: "SQLite (node:sqlite)",
        filename: path.basename(DB_PATH),
        sizeBytes: dbSizeBytes,
      },
    });
  });

  app.post(
    "/api/admin/uploads",
    express.json({ limit: "10mb" }),
    requireAdmin,
    (req: Request, res: Response) => {
      try {
        const dataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl : "";
        let base64Data = typeof req.body?.base64 === "string" ? req.body.base64 : "";

        if (dataUrl) {
          const commaIdx = dataUrl.indexOf(",");
          if (commaIdx === -1 || !dataUrl.startsWith("data:image/")) {
            res.status(400).json({ error: "Format berkas gambar tidak valid." });
            return;
          }
          base64Data = dataUrl.slice(commaIdx + 1);
        }

        if (!base64Data) {
          res.status(400).json({ error: "Data gambar tidak ditemukan." });
          return;
        }

        const buffer = Buffer.from(base64Data, "base64");
        if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
          res.status(400).json({
            error: "Ukuran gambar harus di bawah 5 MB.",
          });
          return;
        }

        const detected = detectImageMimeFromMagicBytes(buffer);
        if (!detected) {
          res.status(400).json({
            error: "Format gambar tidak didukung. Gunakan berkas JPEG, PNG, atau WebP.",
          });
          return;
        }

        const fileName = `${crypto.randomUUID()}${detected.ext}`;
        const targetPath = resolveSafeUploadPath(UPLOAD_DIR, fileName);
        if (!targetPath) {
          res.status(400).json({ error: "Nama berkas tidak aman." });
          return;
        }

        fs.writeFileSync(targetPath, buffer);
        res.status(201).json({
          url: `/assets/uploads/${fileName}`,
          mime: detected.mime,
          sizeBytes: buffer.length,
        });
      } catch {
        res.status(500).json({ error: "Gagal mengunggah gambar ke server." });
      }
    }
  );

  // ==================== ADMIN COURSES CRUD ====================

  app.get("/api/admin/courses", requireAdmin, (_req: Request, res: Response) => {
    const items = db
      .prepare("SELECT * FROM courses ORDER BY is_featured DESC, updated_at DESC")
      .all()
      .map((row) => serializeCourse(row as Record<string, unknown>));
    res.json({ items });
  });

  app.post("/api/admin/courses", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: "Judul program/kursus wajib diisi minimal 3 karakter." });
      return;
    }

    const thumbnail = cleanString(body.thumbnail, 500);
    if (!isSafeMediaUrl(thumbnail)) {
      res.status(400).json({ error: "URL gambar thumbnail tidak valid." });
      return;
    }

    const rawSlug = cleanString(body.slug, 120) || title;
    let slug = slugify(rawSlug) || `kursus-${Date.now()}`;
    const existingSlug = db
      .prepare("SELECT id FROM courses WHERE slug = ?")
      .get(slug) as { id: string } | undefined;
    if (existingSlug) {
      slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
    }

    const category = cleanString(body.category, 100) || "Full-Stack Web Development";
    const categorySlug = slugify(cleanString(body.categorySlug, 100) || category);
    const pathType = body.pathType === "soft-skills" ? "soft-skills" : "hard-skills";
    const level = VALID_LEVELS.has(body.level) ? String(body.level) : "Beginner";
    const levelLabelId =
      cleanString(body.levelLabelId, 80) ||
      (level === "Beginner"
        ? "Pemula"
        : level === "Intermediate"
          ? "Menengah"
          : "Lanjutan");
    const duration = cleanString(body.duration, 80) || "4 Minggu";
    const format = normalizeFormats(body.format);
    const price = cleanOptionalNumber(body.price);
    const now = new Date().toISOString();
    const id = `crs-${crypto.randomUUID()}`;

    const description = cleanString(body.description, 500);
    const longDescription = cleanString(body.longDescription, 4000) || description;
    const seoObj = (body.seo ?? {}) as Record<string, unknown>;
    const seoTitle = cleanString(seoObj.title, 160) || `${title} | ARIDEV STUDIO`;
    const seoDescription = cleanString(seoObj.description, 320) || description;

    db.prepare(
      `INSERT INTO courses (
        id, slug, title, category, category_slug, path_type, description, long_description,
        thumbnail, visual_accent, level, level_label_id, duration, format_json, price,
        learning_outcomes_json, skills_gained_json, curriculum_json, target_participants_json,
        prerequisites_json, faqs_json, instructor_id, is_featured, is_published,
        is_sample_curriculum, seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      category,
      categorySlug,
      pathType,
      description,
      longDescription,
      thumbnail,
      cleanString(body.visualAccent, 30) || "blue",
      level,
      levelLabelId,
      duration,
      JSON.stringify(format),
      price,
      JSON.stringify(cleanStringArray(body.learningOutcomes)),
      JSON.stringify(cleanStringArray(body.skillsGained)),
      JSON.stringify(sanitizeCurriculum(body.curriculum)),
      JSON.stringify(cleanStringArray(body.targetParticipants)),
      JSON.stringify(cleanStringArray(body.prerequisites)),
      JSON.stringify(sanitizeCourseFaqs(body.faqs)),
      cleanString(body.instructorId, 100) || null,
      body.isFeatured ? 1 : 0,
      body.isPublished === false ? 0 : 1,
      body.isSampleCurriculum ? 1 : 0,
      seoTitle,
      seoDescription,
      now,
      now
    );

    const created = db.prepare("SELECT * FROM courses WHERE id = ?").get(id);
    res.status(201).json({ item: serializeCourse(created as Record<string, unknown>) });
  });

  app.put("/api/admin/courses/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM courses WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: "Data kursus tidak ditemukan." });
      return;
    }

    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: "Judul program/kursus wajib diisi minimal 3 karakter." });
      return;
    }

    const thumbnail = cleanString(body.thumbnail, 500);
    if (!isSafeMediaUrl(thumbnail)) {
      res.status(400).json({ error: "URL gambar thumbnail tidak valid." });
      return;
    }

    let slug = slugify(cleanString(body.slug, 120) || String(existing.slug));
    const conflict = db
      .prepare("SELECT id FROM courses WHERE slug = ? AND id != ?")
      .get(slug, id) as { id: string } | undefined;
    if (conflict) {
      slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
    }

    const category = cleanString(body.category, 100) || String(existing.category);
    const categorySlug = slugify(cleanString(body.categorySlug, 100) || category);
    const pathType = body.pathType === "soft-skills" ? "soft-skills" : "hard-skills";
    const level = VALID_LEVELS.has(body.level) ? String(body.level) : String(existing.level);
    const levelLabelId = cleanString(body.levelLabelId, 80) || String(existing.level_label_id);
    const duration = cleanString(body.duration, 80) || String(existing.duration);
    const format = normalizeFormats(body.format);
    const price = cleanOptionalNumber(body.price);
    const description = cleanString(body.description, 500);
    const longDescription = cleanString(body.longDescription, 4000) || description;
    const seoObj = (body.seo ?? {}) as Record<string, unknown>;
    const seoTitle = cleanString(seoObj.title, 160) || `${title} | ARIDEV STUDIO`;
    const seoDescription = cleanString(seoObj.description, 320) || description;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE courses SET
        slug = ?, title = ?, category = ?, category_slug = ?, path_type = ?,
        description = ?, long_description = ?, thumbnail = ?, visual_accent = ?,
        level = ?, level_label_id = ?, duration = ?, format_json = ?, price = ?,
        learning_outcomes_json = ?, skills_gained_json = ?, curriculum_json = ?,
        target_participants_json = ?, prerequisites_json = ?, faqs_json = ?,
        instructor_id = ?, is_featured = ?, is_published = ?, is_sample_curriculum = ?,
        seo_title = ?, seo_description = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      slug,
      title,
      category,
      categorySlug,
      pathType,
      description,
      longDescription,
      thumbnail,
      cleanString(body.visualAccent, 30) || "blue",
      level,
      levelLabelId,
      duration,
      JSON.stringify(format),
      price,
      JSON.stringify(cleanStringArray(body.learningOutcomes)),
      JSON.stringify(cleanStringArray(body.skillsGained)),
      JSON.stringify(sanitizeCurriculum(body.curriculum)),
      JSON.stringify(cleanStringArray(body.targetParticipants)),
      JSON.stringify(cleanStringArray(body.prerequisites)),
      JSON.stringify(sanitizeCourseFaqs(body.faqs)),
      cleanString(body.instructorId, 100) || null,
      body.isFeatured ? 1 : 0,
      body.isPublished === false ? 0 : 1,
      body.isSampleCurriculum ? 1 : 0,
      seoTitle,
      seoDescription,
      now,
      id
    );

    const updated = db.prepare("SELECT * FROM courses WHERE id = ?").get(id);
    res.json({ item: serializeCourse(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/courses/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM courses WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Data kursus tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== ADMIN DOCUMENTATION CRUD ====================

  app.get("/api/admin/documentation", requireAdmin, (_req: Request, res: Response) => {
    const items = db
      .prepare("SELECT * FROM documentation ORDER BY sort_order ASC, created_at DESC")
      .all()
      .map((row) => serializeDocumentation(row as Record<string, unknown>));
    res.json({ items });
  });

  app.post("/api/admin/documentation", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    const image = cleanString(body.image, 500);

    if (title.length < 3) {
      res.status(400).json({ error: "Judul dokumentasi wajib diisi." });
      return;
    }
    if (!image || !isSafeMediaUrl(image)) {
      res.status(400).json({ error: "Foto dokumentasi wajib diisi dengan URL atau unggahan yang valid." });
      return;
    }

    const webSrc = cleanString(body.webSrc, 500);
    if (webSrc && !isSafeMediaUrl(webSrc)) {
      res.status(400).json({ error: "URL webSrc tidak valid." });
      return;
    }

    const category = VALID_GALLERY_CATEGORIES.has(body.category)
      ? String(body.category)
      : "Workshop & Seminar";
    const orientation = body.orientation === "portrait" ? "portrait" : "landscape";
    const id = `doc-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO documentation (
        id, title, category, location, date_label, caption, image, web_src,
        orientation, object_position, alt, event_slug, is_featured, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      title,
      category,
      cleanString(body.location, 160) || "Sukabumi",
      cleanString(body.dateLabel, 100) || "Dokumentasi Terbaru",
      cleanString(body.caption, 1000),
      image,
      webSrc || null,
      orientation,
      cleanString(body.objectPosition, 60) || null,
      cleanString(body.alt, 300) || title,
      cleanString(body.eventSlug, 120) || null,
      body.isFeatured ? 1 : 0,
      cleanOptionalNumber(body.sortOrder) ?? 0,
      now,
      now
    );

    const created = db.prepare("SELECT * FROM documentation WHERE id = ?").get(id);
    res.status(201).json({ item: serializeDocumentation(created as Record<string, unknown>) });
  });

  app.put("/api/admin/documentation/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM documentation WHERE id = ?").get(id);
    if (!existing) {
      res.status(404).json({ error: "Data dokumentasi tidak ditemukan." });
      return;
    }

    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    const image = cleanString(body.image, 500);
    if (title.length < 3 || !image || !isSafeMediaUrl(image)) {
      res.status(400).json({ error: "Judul dan foto dokumentasi yang valid wajib diisi." });
      return;
    }

    const webSrc = cleanString(body.webSrc, 500);
    if (webSrc && !isSafeMediaUrl(webSrc)) {
      res.status(400).json({ error: "URL webSrc tidak valid." });
      return;
    }

    const category = VALID_GALLERY_CATEGORIES.has(body.category)
      ? String(body.category)
      : "Workshop & Seminar";
    const orientation = body.orientation === "portrait" ? "portrait" : "landscape";
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE documentation SET
        title = ?, category = ?, location = ?, date_label = ?, caption = ?,
        image = ?, web_src = ?, orientation = ?, object_position = ?, alt = ?,
        event_slug = ?, is_featured = ?, sort_order = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      title,
      category,
      cleanString(body.location, 160) || "Sukabumi",
      cleanString(body.dateLabel, 100) || "Dokumentasi Terbaru",
      cleanString(body.caption, 1000),
      image,
      webSrc || null,
      orientation,
      cleanString(body.objectPosition, 60) || null,
      cleanString(body.alt, 300) || title,
      cleanString(body.eventSlug, 120) || null,
      body.isFeatured ? 1 : 0,
      cleanOptionalNumber(body.sortOrder) ?? 0,
      now,
      id
    );

    const updated = db.prepare("SELECT * FROM documentation WHERE id = ?").get(id);
    res.json({ item: serializeDocumentation(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/documentation/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM documentation WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Data dokumentasi tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== ADMIN EVENTS CRUD ====================

  app.get("/api/admin/events", requireAdmin, (_req: Request, res: Response) => {
    const items = db
      .prepare("SELECT * FROM events ORDER BY event_date DESC, created_at DESC")
      .all()
      .map((row) => serializeEvent(row as Record<string, unknown>));
    res.json({ items });
  });

  app.post("/api/admin/events", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: "Judul event wajib diisi minimal 3 karakter." });
      return;
    }

    const poster = cleanString(body.poster, 500);
    if (!isSafeMediaUrl(poster)) {
      res.status(400).json({ error: "URL poster event tidak valid." });
      return;
    }
    const registrationUrl = cleanString(body.registrationUrl, 500);
    const meetingUrl = cleanString(body.meetingUrl, 500);
    if (!isSafeHttpUrl(registrationUrl) || !isSafeHttpUrl(meetingUrl)) {
      res.status(400).json({ error: "Tautan pendaftaran/meeting harus menggunakan http:// atau https://." });
      return;
    }

    let slug = slugify(cleanString(body.slug, 120) || title) || `event-${Date.now()}`;
    const conflict = db.prepare("SELECT id FROM events WHERE slug = ?").get(slug);
    if (conflict) slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;

    const format = VALID_LEARNING_FORMATS.has(body.format) ? String(body.format) : "Online";
    const status = VALID_EVENT_STATUS.has(body.status) ? String(body.status) : "upcoming";
    const id = `evt-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const description = cleanString(body.description, 500);
    const longDescription = cleanString(body.longDescription, 4000) || description;
    const seoObj = (body.seo ?? {}) as Record<string, unknown>;

    db.prepare(
      `INSERT INTO events (
        id, slug, title, category, description, long_description, poster, poster_web_src,
        poster_fit, poster_position, event_date, start_time, end_time, location, format,
        registration_deadline, registration_url, meeting_url, requirements_json, agenda_json,
        status, speaker, collaborators, gallery_photos_json, is_published, is_sample_event,
        seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title,
      cleanString(body.category, 100) || "Webinar",
      description,
      longDescription,
      poster,
      cleanString(body.posterWebSrc, 500) || null,
      body.posterFit === "cover" || body.posterFit === "contain" ? body.posterFit : "cover",
      cleanString(body.posterPosition, 60) || null,
      cleanString(body.eventDate, 80) || now.slice(0, 10),
      cleanString(body.startTime, 20) || null,
      cleanString(body.endTime, 20) || null,
      cleanString(body.location, 200) || "Online",
      format,
      cleanString(body.registrationDeadline, 80) || null,
      registrationUrl || null,
      meetingUrl || null,
      JSON.stringify(cleanStringArray(body.requirements)),
      JSON.stringify(sanitizeAgenda(body.agenda)),
      status,
      cleanString(body.speaker, 200) || null,
      cleanString(body.collaborators, 300) || null,
      JSON.stringify(sanitizeGalleryPhotos(body.galleryPhotos, title)),
      body.isPublished === false ? 0 : 1,
      body.isSampleEvent ? 1 : 0,
      cleanString(seoObj.title, 160) || `${title} | ARIDEV STUDIO`,
      cleanString(seoObj.description, 320) || description,
      now,
      now
    );

    const created = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
    res.status(201).json({ item: serializeEvent(created as Record<string, unknown>) });
  });

  app.put("/api/admin/events/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: "Data event tidak ditemukan." });
      return;
    }

    const body = req.body ?? {};
    const title = cleanString(body.title, 200);
    if (title.length < 3) {
      res.status(400).json({ error: "Judul event wajib diisi minimal 3 karakter." });
      return;
    }

    const poster = cleanString(body.poster, 500);
    const registrationUrl = cleanString(body.registrationUrl, 500);
    const meetingUrl = cleanString(body.meetingUrl, 500);
    if (!isSafeMediaUrl(poster) || !isSafeHttpUrl(registrationUrl) || !isSafeHttpUrl(meetingUrl)) {
      res.status(400).json({ error: "URL poster atau tautan event tidak valid." });
      return;
    }

    let slug = slugify(cleanString(body.slug, 120) || String(existing.slug));
    const conflict = db
      .prepare("SELECT id FROM events WHERE slug = ? AND id != ?")
      .get(slug, id);
    if (conflict) slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;

    const format = VALID_LEARNING_FORMATS.has(body.format) ? String(body.format) : String(existing.format);
    const status = VALID_EVENT_STATUS.has(body.status) ? String(body.status) : String(existing.status);
    const description = cleanString(body.description, 500);
    const longDescription = cleanString(body.longDescription, 4000) || description;
    const seoObj = (body.seo ?? {}) as Record<string, unknown>;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE events SET
        slug = ?, title = ?, category = ?, description = ?, long_description = ?,
        poster = ?, poster_web_src = ?, poster_fit = ?, poster_position = ?,
        event_date = ?, start_time = ?, end_time = ?, location = ?, format = ?,
        registration_deadline = ?, registration_url = ?, meeting_url = ?,
        requirements_json = ?, agenda_json = ?, status = ?, speaker = ?,
        collaborators = ?, gallery_photos_json = ?, is_published = ?, is_sample_event = ?,
        seo_title = ?, seo_description = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      slug,
      title,
      cleanString(body.category, 100) || String(existing.category),
      description,
      longDescription,
      poster,
      cleanString(body.posterWebSrc, 500) || null,
      body.posterFit === "cover" || body.posterFit === "contain" ? body.posterFit : "cover",
      cleanString(body.posterPosition, 60) || null,
      cleanString(body.eventDate, 80) || String(existing.event_date),
      cleanString(body.startTime, 20) || null,
      cleanString(body.endTime, 20) || null,
      cleanString(body.location, 200) || String(existing.location),
      format,
      cleanString(body.registrationDeadline, 80) || null,
      registrationUrl || null,
      meetingUrl || null,
      JSON.stringify(cleanStringArray(body.requirements)),
      JSON.stringify(sanitizeAgenda(body.agenda)),
      status,
      cleanString(body.speaker, 200) || null,
      cleanString(body.collaborators, 300) || null,
      JSON.stringify(
        Array.isArray(body.galleryPhotos)
          ? sanitizeGalleryPhotos(body.galleryPhotos, title)
          : safeJsonParse(existing.gallery_photos_json, [])
      ),
      body.isPublished === false ? 0 : 1,
      body.isSampleEvent ? 1 : 0,
      cleanString(seoObj.title, 160) || `${title} | ARIDEV STUDIO`,
      cleanString(seoObj.description, 320) || description,
      now,
      id
    );

    const updated = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
    res.json({ item: serializeEvent(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/events/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM events WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Data event tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== ADMIN MENTORS CRUD ====================

  app.get("/api/admin/mentors", requireAdmin, (_req: Request, res: Response) => {
    const items = db
      .prepare("SELECT * FROM mentors ORDER BY sort_order ASC, created_at ASC")
      .all()
      .map((row) => serializeMentor(row as Record<string, unknown>));
    res.json({ items });
  });

  app.post("/api/admin/mentors", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const name = cleanString(body.name, 160);
    const photo = cleanString(body.photo, 500);
    const portfolioUrl = cleanString(body.portfolioUrl, 500);

    if (name.length < 2) {
      res.status(400).json({ error: "Nama mentor wajib diisi." });
      return;
    }
    if (!isSafeMediaUrl(photo) || !isSafeHttpUrl(portfolioUrl)) {
      res.status(400).json({ error: "URL foto atau portofolio mentor tidak valid." });
      return;
    }

    const id = `inst-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO mentors (
        id, name, role, industry_background, experience_label, photo, photo_position,
        bio, experience_highlights_json, credentials_title, certifications_json,
        specialties_json, portfolio_url, is_verified, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      name,
      cleanString(body.role, 180),
      cleanString(body.industryBackground, 180),
      cleanString(body.experienceLabel, 120),
      photo,
      cleanString(body.photoPosition, 60) || "object-center",
      cleanString(body.bio, 1500),
      JSON.stringify(cleanStringArray(body.experienceHighlights)),
      cleanString(body.credentialsTitle, 100) || "Sertifikasi Inti",
      JSON.stringify(cleanStringArray(body.certifications)),
      JSON.stringify(cleanStringArray(body.specialties)),
      portfolioUrl || null,
      body.isVerified === false ? 0 : 1,
      cleanOptionalNumber(body.sortOrder) ?? 10,
      now,
      now
    );

    const created = db.prepare("SELECT * FROM mentors WHERE id = ?").get(id);
    res.status(201).json({ item: serializeMentor(created as Record<string, unknown>) });
  });

  app.put("/api/admin/mentors/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM mentors WHERE id = ?").get(id);
    if (!existing) {
      res.status(404).json({ error: "Data mentor tidak ditemukan." });
      return;
    }

    const body = req.body ?? {};
    const name = cleanString(body.name, 160);
    const photo = cleanString(body.photo, 500);
    const portfolioUrl = cleanString(body.portfolioUrl, 500);

    if (name.length < 2 || !isSafeMediaUrl(photo) || !isSafeHttpUrl(portfolioUrl)) {
      res.status(400).json({ error: "Nama, URL foto, atau tautan portofolio tidak valid." });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE mentors SET
        name = ?, role = ?, industry_background = ?, experience_label = ?, photo = ?,
        photo_position = ?, bio = ?, experience_highlights_json = ?, credentials_title = ?,
        certifications_json = ?, specialties_json = ?, portfolio_url = ?, is_verified = ?,
        sort_order = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      name,
      cleanString(body.role, 180),
      cleanString(body.industryBackground, 180),
      cleanString(body.experienceLabel, 120),
      photo,
      cleanString(body.photoPosition, 60) || "object-center",
      cleanString(body.bio, 1500),
      JSON.stringify(cleanStringArray(body.experienceHighlights)),
      cleanString(body.credentialsTitle, 100) || "Sertifikasi Inti",
      JSON.stringify(cleanStringArray(body.certifications)),
      JSON.stringify(cleanStringArray(body.specialties)),
      portfolioUrl || null,
      body.isVerified === false ? 0 : 1,
      cleanOptionalNumber(body.sortOrder) ?? 10,
      now,
      id
    );

    const updated = db.prepare("SELECT * FROM mentors WHERE id = ?").get(id);
    res.json({ item: serializeMentor(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/mentors/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM mentors WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Data mentor tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== ADMIN FAQS CRUD ====================

  app.get("/api/admin/faqs", requireAdmin, (_req: Request, res: Response) => {
    const items = db
      .prepare("SELECT * FROM faqs ORDER BY sort_order ASC, created_at ASC")
      .all()
      .map((row) => serializeFaq(row as Record<string, unknown>));
    res.json({ items });
  });

  app.post("/api/admin/faqs", requireAdmin, (req: Request, res: Response) => {
    const question = cleanString(req.body?.question, 300);
    const answer = cleanString(req.body?.answer, 2000);
    if (question.length < 5 || answer.length < 5) {
      res.status(400).json({ error: "Pertanyaan dan jawaban FAQ wajib diisi." });
      return;
    }
    const id = `faq-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO faqs (id, question, answer, sort_order, is_published, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      question,
      answer,
      cleanOptionalNumber(req.body?.sortOrder) ?? 10,
      req.body?.isPublished === false ? 0 : 1,
      now,
      now
    );
    const created = db.prepare("SELECT * FROM faqs WHERE id = ?").get(id);
    res.status(201).json({ item: serializeFaq(created as Record<string, unknown>) });
  });

  app.put("/api/admin/faqs/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM faqs WHERE id = ?").get(id);
    if (!existing) {
      res.status(404).json({ error: "Data FAQ tidak ditemukan." });
      return;
    }
    const question = cleanString(req.body?.question, 300);
    const answer = cleanString(req.body?.answer, 2000);
    if (question.length < 5 || answer.length < 5) {
      res.status(400).json({ error: "Pertanyaan dan jawaban FAQ wajib diisi." });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE faqs SET question = ?, answer = ?, sort_order = ?, is_published = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      question,
      answer,
      cleanOptionalNumber(req.body?.sortOrder) ?? 10,
      req.body?.isPublished === false ? 0 : 1,
      now,
      id
    );
    const updated = db.prepare("SELECT * FROM faqs WHERE id = ?").get(id);
    res.json({ item: serializeFaq(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/faqs/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM faqs WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Data FAQ tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== ADMIN INQUIRIES ====================

  app.get("/api/admin/inquiries", requireAdmin, (_req: Request, res: Response) => {
    const items = db
      .prepare("SELECT * FROM inquiries ORDER BY created_at DESC")
      .all()
      .map((row) => serializeInquiry(row as Record<string, unknown>));
    res.json({ items });
  });

  app.patch("/api/admin/inquiries/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const existing = db.prepare("SELECT * FROM inquiries WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: "Pesan tidak ditemukan." });
      return;
    }
    const status = VALID_INQUIRY_STATUS.has(req.body?.status)
      ? String(req.body.status)
      : String(existing.status);
    const adminNotes =
      typeof req.body?.adminNotes === "string"
        ? cleanString(req.body.adminNotes, 2000)
        : String(existing.admin_notes ?? "");
    const now = new Date().toISOString();

    db.prepare(
      "UPDATE inquiries SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?"
    ).run(status, adminNotes, now, id);
    const updated = db.prepare("SELECT * FROM inquiries WHERE id = ?").get(id);
    res.json({ item: serializeInquiry(updated as Record<string, unknown>) });
  });

  app.delete("/api/admin/inquiries/:id", requireAdmin, (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 120);
    const info = db.prepare("DELETE FROM inquiries WHERE id = ?").run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: "Pesan tidak ditemukan." });
      return;
    }
    res.json({ ok: true });
  });

  // ==================== ADMIN SETTINGS & BACKUP ====================

  app.get("/api/admin/settings", requireAdmin, (_req: Request, res: Response) => {
    res.json({ settings: getSettingsObject() });
  });

  app.put("/api/admin/settings", requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const websiteUrl = cleanString(body.websiteUrl, 200) || "https://www.aridevstudio.com";
    const instagram = cleanString(body.instagram, 250);
    const linkedin = cleanString(body.linkedin, 250);
    const youtube = cleanString(body.youtube, 250);
    const github = cleanString(body.github, 250);

    if (
      !isSafeHttpUrl(websiteUrl) ||
      !isSafeHttpUrl(instagram) ||
      !isSafeHttpUrl(linkedin) ||
      !isSafeHttpUrl(youtube) ||
      !isSafeHttpUrl(github)
    ) {
      res.status(400).json({ error: "Semua URL website dan media sosial harus diawali http:// atau https://." });
      return;
    }

    const settings = {
      brandName: cleanString(body.brandName, 120) || "ARIDEV STUDIO CREATIVE",
      legalName: cleanString(body.legalName, 160) || "PT ARIDEV STUDIO CREATIVE",
      foundedYear: cleanOptionalNumber(body.foundedYear) ?? 2021,
      websiteUrl,
      tagline: cleanString(body.tagline, 250),
      regionFocus: cleanString(body.regionFocus, 200),
      whatsappNumber: cleanString(body.whatsappNumber, 30).replace(/[^\d]/g, ""),
      whatsappDisplay: cleanString(body.whatsappDisplay, 40),
      contactEmail: cleanString(body.contactEmail, 160),
      officialAddress: cleanString(body.officialAddress, 300),
      operatingHours: cleanString(body.operatingHours, 200),
      instagram,
      linkedin,
      youtube,
      github,
    };

    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run("company_profile", JSON.stringify(settings), now);

    res.json({ settings });
  });

  app.get("/api/admin/backup", requireAdmin, (_req: Request, res: Response) => {
    // Intentionally excludes `admins` password hashes and `sessions`
    const payload = {
      exportedAt: new Date().toISOString(),
      source: "PT ARIDEV STUDIO CREATIVE — SQLite Backup",
      data: {
        courses: db
          .prepare("SELECT * FROM courses")
          .all()
          .map((row) => serializeCourse(row as Record<string, unknown>)),
        documentation: db
          .prepare("SELECT * FROM documentation")
          .all()
          .map((row) => serializeDocumentation(row as Record<string, unknown>)),
        events: db
          .prepare("SELECT * FROM events")
          .all()
          .map((row) => serializeEvent(row as Record<string, unknown>)),
        mentors: db
          .prepare("SELECT * FROM mentors")
          .all()
          .map((row) => serializeMentor(row as Record<string, unknown>)),
        faqs: db
          .prepare("SELECT * FROM faqs")
          .all()
          .map((row) => serializeFaq(row as Record<string, unknown>)),
        inquiries: db
          .prepare("SELECT * FROM inquiries")
          .all()
          .map((row) => serializeInquiry(row as Record<string, unknown>)),
        settings: getSettingsObject(),
        ...getBelajarBackupData(),
      },
    };

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="aridev-sqlite-backup-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.send(JSON.stringify(payload, null, 2));
  });

  // Register self-paced video LMS routes (/api/belajar/*)
  registerBelajarRoutes(app, { checkRateLimit, getClientIp });

  // Unknown API route handler
  app.all(/^\/api\/.*/, (_req: Request, res: Response) => {
    res.status(404).json({ error: "Endpoint API tidak ditemukan." });
  });

  // ==================== VITE / STATIC FRONTEND ====================

  if (!IS_PROD) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `ARIDEV Studio server berjalan di http://0.0.0.0:${PORT} (mode: ${IS_PROD ? "production" : "development"})`
    );
  });
}

startServer().catch((err) => {
  console.error("Gagal menjalankan server:", err);
  process.exit(1);
});
