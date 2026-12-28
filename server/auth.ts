import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { db } from "./db";

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function verifyEnvPasscode(password: string): boolean {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (!configured) return false;
  const a = Buffer.from(password, "utf8");
  const b = Buffer.from(configured, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function hasEnvAdminPassword(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

export function countAdmins(): number {
  const row = db.prepare("SELECT COUNT(*) AS cnt FROM admins").get() as {
    cnt: number;
  };
  return Number(row?.cnt ?? 0);
}

export function createSession(adminId: string, label: string): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const now = new Date().toISOString();

  // Clean expired sessions opportunistically
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare(
    "INSERT INTO sessions (token_hash, admin_id, label, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(tokenHash, adminId, label, expiresAt, now);

  return { token, expiresAt };
}

export function revokeSession(token: string): void {
  const tokenHash = hashToken(token);
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export interface AuthenticatedAdminRequest extends Request {
  admin?: { id: string; label: string; token: string };
}

export function requireAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sesi admin tidak ditemukan. Silakan masuk terlebih dahulu." });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Token sesi tidak valid." });
    return;
  }

  const tokenHash = hashToken(token);
  const session = db
    .prepare("SELECT admin_id, label, expires_at FROM sessions WHERE token_hash = ?")
    .get(tokenHash) as
    | { admin_id: string; label: string; expires_at: number }
    | undefined;

  if (!session || session.expires_at < Date.now()) {
    if (session) {
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    }
    res.status(401).json({ error: "Sesi admin telah berakhir. Silakan masuk kembali." });
    return;
  }

  req.admin = { id: session.admin_id, label: session.label, token };
  next();
}

// ==================== BELAJAR LMS STUDENT AUTH ====================

const STUDENT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createStudentSession(studentId: string): {
  token: string;
  expiresAt: number;
} {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + STUDENT_SESSION_TTL_MS;
  const now = new Date().toISOString();

  db.prepare("DELETE FROM belajar_student_sessions WHERE expires_at < ?").run(Date.now());
  db.prepare(
    "INSERT INTO belajar_student_sessions (token_hash, student_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(tokenHash, studentId, expiresAt, now);

  return { token, expiresAt };
}

export function revokeStudentSession(token: string): void {
  const tokenHash = hashToken(token);
  db.prepare("DELETE FROM belajar_student_sessions WHERE token_hash = ?").run(tokenHash);
}

export interface AuthenticatedStudentRequest extends Request {
  student?: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl: string;
    authProvider: string;
    token: string;
  };
}

export function getOptionalStudent(
  req: Request
): {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  authProvider: string;
  token: string;
} | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;

  const tokenHash = hashToken(token);
  const session = db
    .prepare(
      `SELECT s.student_id, s.expires_at, st.full_name, st.email, st.phone,
              st.avatar_url, st.auth_provider, st.is_active
       FROM belajar_student_sessions s
       JOIN belajar_students st ON st.id = s.student_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        student_id: string;
        expires_at: number;
        full_name: string;
        email: string;
        phone: string;
        avatar_url: string;
        auth_provider: string;
        is_active: number;
      }
    | undefined;

  if (!session || session.expires_at < Date.now() || Number(session.is_active ?? 1) !== 1) {
    if (session) {
      db.prepare("DELETE FROM belajar_student_sessions WHERE token_hash = ?").run(tokenHash);
    }
    return null;
  }

  return {
    id: session.student_id,
    fullName: session.full_name,
    email: session.email,
    phone: session.phone ?? "",
    avatarUrl: session.avatar_url ?? "",
    authProvider: session.auth_provider ?? "password",
    token,
  };
}

export function requireStudent(
  req: AuthenticatedStudentRequest,
  res: Response,
  next: NextFunction
): void {
  const student = getOptionalStudent(req);
  if (!student) {
    res.status(401).json({ error: "Silakan masuk ke akun siswa terlebih dahulu." });
    return;
  }
  req.student = student;
  next();
}

