import type { Course } from "../types/course";
import type { EventItem } from "../types/event";
import type { Instructor } from "../types/article";
import type { GalleryItem } from "../data/gallery";

export interface FaqRecord {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SiteSettingsRecord {
  brandName: string;
  legalName: string;
  foundedYear: number;
  websiteUrl: string;
  tagline: string;
  regionFocus: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  contactEmail: string;
  officialAddress: string;
  operatingHours: string;
  instagram: string;
  linkedin: string;
  youtube: string;
  github: string;
}

export type InquiryStatus = "baru" | "diproses" | "selesai";

export interface InquiryRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  interest: string;
  format: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentationRecord extends GalleryItem {
  eventSlug?: string;
  isFeatured: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BootstrapResponse {
  courses: Course[];
  documentation: DocumentationRecord[];
  events: EventItem[];
  mentors: Instructor[];
  faqs: FaqRecord[];
  settings: Partial<SiteSettingsRecord>;
}

export interface AdminOverviewResponse {
  stats: {
    courses: number;
    publishedCourses: number;
    documentation: number;
    events: number;
    mentors: number;
    faqs: number;
    inquiries: number;
    newInquiries: number;
    users?: number;
    pendingPayments?: number;
  };
  recentInquiries: InquiryRecord[];
  database: {
    engine: string;
    filename: string;
    sizeBytes: number;
  };
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : `Permintaan gagal (${res.status})`;
    throw new ApiError(errMsg, res.status);
  }

  return data as T;
}

// Public API
export function fetchPublicBootstrap(): Promise<BootstrapResponse> {
  return requestJson<BootstrapResponse>("/api/public/bootstrap");
}

export function submitPublicInquiry(payload: {
  fullName: string;
  email: string;
  phone: string;
  interest: string;
  format: string;
  message: string;
}): Promise<{ id: string; message: string }> {
  return requestJson("/api/public/inquiries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Admin Auth API
export function fetchAdminAuthStatus(): Promise<{
  needsSetup: boolean;
  envPasswordEnabled: boolean;
}> {
  return requestJson("/api/admin/auth/status");
}

export function setupAdminAccount(payload: {
  username: string;
  email: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; admin: { id: string; label: string; email?: string } }> {
  return requestJson("/api/admin/auth/setup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginAdmin(payload: {
  identifier: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; admin: { id: string; label: string; email?: string } }> {
  return requestJson("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logoutAdmin(token: string): Promise<{ ok: boolean }> {
  return requestJson("/api/admin/auth/logout", { method: "POST" }, token);
}

// Admin Overview & Uploads
export function fetchAdminOverview(token: string): Promise<AdminOverviewResponse> {
  return requestJson("/api/admin/overview", {}, token);
}

export function uploadAdminImage(
  token: string,
  dataUrl: string
): Promise<{ url: string; mime: string; sizeBytes: number }> {
  return requestJson(
    "/api/admin/uploads",
    { method: "POST", body: JSON.stringify({ dataUrl }) },
    token
  );
}

// Generic Admin Resource Helpers
export function adminList<T>(resource: string, token: string): Promise<{ items: T[] }> {
  return requestJson(`/api/admin/${resource}`, {}, token);
}

export function adminCreate<T>(
  resource: string,
  payload: unknown,
  token: string
): Promise<{ item: T }> {
  return requestJson(
    `/api/admin/${resource}`,
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export function adminUpdate<T>(
  resource: string,
  id: string,
  payload: unknown,
  token: string
): Promise<{ item: T }> {
  return requestJson(
    `/api/admin/${resource}/${encodeURIComponent(id)}`,
    { method: "PUT", body: JSON.stringify(payload) },
    token
  );
}

export function adminPatch<T>(
  resource: string,
  id: string,
  payload: unknown,
  token: string
): Promise<{ item: T }> {
  return requestJson(
    `/api/admin/${resource}/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    token
  );
}

export function adminDelete(
  resource: string,
  id: string,
  token: string
): Promise<{ ok: boolean }> {
  return requestJson(
    `/api/admin/${resource}/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    token
  );
}

export function fetchAdminSettings(
  token: string
): Promise<{ settings: SiteSettingsRecord }> {
  return requestJson("/api/admin/settings", {}, token);
}

export function updateAdminSettings(
  token: string,
  settings: SiteSettingsRecord
): Promise<{ settings: SiteSettingsRecord }> {
  return requestJson(
    "/api/admin/settings",
    { method: "PUT", body: JSON.stringify(settings) },
    token
  );
}

export async function downloadAdminBackup(token: string): Promise<void> {
  const res = await fetch("/api/admin/backup", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new ApiError("Gagal mengunduh cadangan database.", res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `aridev-sqlite-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
