import { ApiError } from "./api";

export interface BelajarResource {
  title: string;
  url: string;
}

export interface BelajarLesson {
  id: string;
  chapterId: string;
  title: string;
  summary: string;
  videoUrl: string;
  durationLabel: string;
  durationSeconds: number;
  isFreePreview: boolean;
  isUnlocked: boolean;
  resources: BelajarResource[];
  sortOrder: number;
  isCompleted: boolean;
  note: string;
}

export interface BelajarChapter {
  id: string;
  courseId: string;
  title: string;
  sortOrder: number;
  lessons: BelajarLesson[];
}

export interface BelajarCourseSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  thumbnail: string;
  trailerUrl: string;
  price: number;
  totalDurationLabel: string;
  tools: string[];
  outcomes: string[];
  instructorId: string;
  instructorName: string;
  instructorRole: string;
  instructorPhoto: string;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  chapterCount: number;
  lessonCount: number;
  previewCount: number;
  studentCount: number;
}

export interface BelajarEnrollmentInfo {
  id: string;
  accessStatus: "aktif" | "menunggu_konfirmasi" | "dibatalkan";
  priceSnapshot: number;
  lastLessonId: string;
  certificateCode: string;
  completedAt: string | null;
}

export interface BelajarCourseDetail extends BelajarCourseSummary {
  chapters: BelajarChapter[];
  enrollment: BelajarEnrollmentInfo | null;
  hasFullAccess: boolean;
  completedLessons: number;
  progressPercent: number;
}

export interface BelajarStudent {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  authProvider?: "password" | "google" | "both" | string;
}

export type BelajarPaymentStatus =
  | "menunggu_pembayaran"
  | "menunggu_verifikasi"
  | "disetujui"
  | "ditolak";

export interface BelajarPaymentAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface BelajarPaymentInfo {
  instructions: string;
  accounts: BelajarPaymentAccount[];
  qrisImageUrl: string;
  whatsappConfirmNote: string;
}

export interface BelajarPaymentItem {
  id: string;
  invoiceCode: string;
  enrollmentId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  courseThumbnail: string;
  amount: number;
  paymentMethod: string;
  senderName: string;
  senderBank: string;
  transferDate: string;
  notes: string;
  hasProof: boolean;
  proofMime: string;
  proofOriginalName: string;
  status: BelajarPaymentStatus | string;
  rejectionReason: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BelajarMyEnrollmentItem {
  id: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  courseCategory: string;
  courseLevel: string;
  courseThumbnail: string;
  totalDurationLabel: string;
  instructorName: string;
  priceSnapshot: number;
  accessStatus: "aktif" | "menunggu_konfirmasi" | "dibatalkan";
  lastLessonId: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  certificateCode: string;
  completedAt: string | null;
  createdAt: string;
  latestPaymentId?: string;
  latestInvoiceCode?: string;
  latestPaymentStatus?: string;
  latestRejectionReason?: string;
}

export interface BelajarDiscussionItem {
  id: string;
  courseId: string;
  courseTitle?: string;
  lessonId: string;
  lessonTitle?: string;
  authorType: "student" | "mentor" | string;
  authorName: string;
  body: string;
  parentId: string | null;
  createdAt: string;
}

export interface AdminBelajarCourse extends BelajarCourseSummary {
  chapters: BelajarChapter[];
}

export interface AdminBelajarEnrollment {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  priceSnapshot: number;
  accessStatus: "aktif" | "menunggu_konfirmasi" | "dibatalkan";
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  certificateCode: string;
  adminNotes: string;
  createdAt: string;
}

export function isSafeDisplayUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseSafeVideoEmbed(
  url?: string
): { kind: "iframe"; src: string } | { kind: "video"; src: string } | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    // YouTube
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${v}?rel=0` };
      }
      if (parsed.pathname.startsWith("/embed/")) {
        const id = parsed.pathname.split("/embed/")[1]?.split("/")[0];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
        }
      }
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
      }
    }
    // Vimeo
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
      }
    }
    if (host === "player.vimeo.com" && parsed.pathname.startsWith("/video/")) {
      return { kind: "iframe", src: parsed.toString() };
    }
    // Direct video file
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { kind: "video", src: parsed.toString() };
    }
  } catch {
    return null;
  }

  return null;
}

async function belajarRequest<T>(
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
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : `Permintaan gagal (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

// Public
export function fetchBelajarCourses(): Promise<{ items: BelajarCourseSummary[] }> {
  return belajarRequest("/api/belajar/courses");
}

export function fetchBelajarCourseBySlug(
  slug: string,
  token?: string | null
): Promise<{ item: BelajarCourseDetail }> {
  return belajarRequest(`/api/belajar/courses/${encodeURIComponent(slug)}`, {}, token);
}

export function fetchLessonDiscussions(
  slug: string,
  lessonId: string
): Promise<{ items: BelajarDiscussionItem[] }> {
  return belajarRequest(
    `/api/belajar/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}/discussions`
  );
}

export function postLessonDiscussion(
  token: string,
  slug: string,
  lessonId: string,
  payload: { body: string; parentId?: string | null }
): Promise<{ item: BelajarDiscussionItem }> {
  return belajarRequest(
    `/api/belajar/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}/discussions`,
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

// Student Auth
export function registerBelajarStudent(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  return belajarRequest("/api/belajar/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginBelajarStudent(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  return belajarRequest("/api/belajar/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginBelajarWithGoogle(
  accessToken: string
): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  return belajarRequest("/api/belajar/auth/google", {
    method: "POST",
    body: JSON.stringify({ accessToken }),
  });
}

export function updateMyBelajarProfile(
  token: string,
  payload: { fullName: string; phone: string }
): Promise<{ student: BelajarStudent }> {
  return belajarRequest(
    "/api/belajar/my/profile",
    { method: "PATCH", body: JSON.stringify(payload) },
    token
  );
}

export function logoutBelajarStudent(token: string): Promise<{ ok: boolean }> {
  return belajarRequest("/api/belajar/auth/logout", { method: "POST" }, token);
}

// Payment Info & Student Payments
export function fetchBelajarPaymentInfo(): Promise<{ item: BelajarPaymentInfo }> {
  return belajarRequest("/api/belajar/payment-info");
}

export function fetchMyBelajarPayments(
  token: string
): Promise<{ items: BelajarPaymentItem[] }> {
  return belajarRequest("/api/belajar/my/payments", {}, token);
}

export function uploadPaymentProof(
  token: string,
  paymentId: string,
  payload: {
    paymentMethod: string;
    senderName: string;
    senderBank: string;
    transferDate: string;
    notes: string;
    fileName: string;
    dataUrl: string;
  }
): Promise<{ item: BelajarPaymentItem; message: string }> {
  return belajarRequest(
    `/api/belajar/my/payments/${encodeURIComponent(paymentId)}/proof`,
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export async function fetchAuthorizedProofBlob(
  url: string,
  token: string
): Promise<{ objectUrl: string; mime: string }> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    let msg = "Gagal memuat bukti pembayaran.";
    try {
      const data = await res.json();
      if (data && typeof data.error === "string") msg = data.error;
    } catch {
      // ignore non-json error
    }
    throw new ApiError(msg, res.status);
  }
  const blob = await res.blob();
  return { objectUrl: URL.createObjectURL(blob), mime: blob.type };
}

// Student Workspace
export function fetchMyBelajarEnrollments(
  token: string
): Promise<{ items: BelajarMyEnrollmentItem[] }> {
  return belajarRequest("/api/belajar/my/enrollments", {}, token);
}

export function enrollBelajarCourse(
  token: string,
  courseId: string
): Promise<{
  id: string;
  accessStatus: "aktif" | "menunggu_konfirmasi" | "dibatalkan";
  priceSnapshot: number;
  paymentId?: string;
  invoiceCode?: string;
  message: string;
}> {
  return belajarRequest(
    "/api/belajar/my/enrollments",
    { method: "POST", body: JSON.stringify({ courseId }) },
    token
  );
}

export function toggleLessonComplete(
  token: string,
  slug: string,
  lessonId: string,
  completed: boolean
): Promise<{
  ok: boolean;
  isCompleted: boolean;
  totalLessons: number;
  completedLessons: number;
  percent: number;
  certificateCode: string;
}> {
  return belajarRequest(
    `/api/belajar/my/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}/complete`,
    { method: "POST", body: JSON.stringify({ completed }) },
    token
  );
}

export function saveLessonNote(
  token: string,
  slug: string,
  lessonId: string,
  note: string
): Promise<{ ok: boolean; note: string }> {
  return belajarRequest(
    `/api/belajar/my/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}/note`,
    { method: "POST", body: JSON.stringify({ note }) },
    token
  );
}

// Admin
export function fetchAdminBelajarCourses(
  token: string
): Promise<{ items: AdminBelajarCourse[] }> {
  return belajarRequest("/api/admin/belajar/courses", {}, token);
}

export function createAdminBelajarCourse(
  token: string,
  payload: Record<string, unknown>
): Promise<{ item: AdminBelajarCourse }> {
  return belajarRequest(
    "/api/admin/belajar/courses",
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export function updateAdminBelajarCourse(
  token: string,
  id: string,
  payload: Record<string, unknown>
): Promise<{ item: BelajarCourseSummary }> {
  return belajarRequest(
    `/api/admin/belajar/courses/${encodeURIComponent(id)}`,
    { method: "PUT", body: JSON.stringify(payload) },
    token
  );
}

export function deleteAdminBelajarCourse(
  token: string,
  id: string
): Promise<{ ok: boolean }> {
  return belajarRequest(
    `/api/admin/belajar/courses/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    token
  );
}

export function saveAdminBelajarCurriculum(
  token: string,
  courseId: string,
  chapters: {
    id?: string;
    title: string;
    lessons: {
      id?: string;
      title: string;
      summary: string;
      videoUrl: string;
      durationLabel: string;
      isFreePreview: boolean;
      resources: BelajarResource[];
    }[];
  }[]
): Promise<{ chapters: BelajarChapter[] }> {
  return belajarRequest(
    `/api/admin/belajar/courses/${encodeURIComponent(courseId)}/curriculum`,
    { method: "PUT", body: JSON.stringify({ chapters }) },
    token
  );
}

export function fetchAdminBelajarEnrollments(
  token: string
): Promise<{ items: AdminBelajarEnrollment[] }> {
  return belajarRequest("/api/admin/belajar/enrollments", {}, token);
}

export function patchAdminBelajarEnrollment(
  token: string,
  id: string,
  payload: { accessStatus: string; adminNotes: string }
): Promise<{ ok: boolean; accessStatus: string }> {
  return belajarRequest(
    `/api/admin/belajar/enrollments/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    token
  );
}

export function fetchAdminBelajarDiscussions(
  token: string
): Promise<{ items: BelajarDiscussionItem[] }> {
  return belajarRequest("/api/admin/belajar/discussions", {}, token);
}

export function replyAdminBelajarDiscussion(
  token: string,
  payload: {
    courseId: string;
    lessonId: string;
    parentId?: string | null;
    authorName: string;
    body: string;
  }
): Promise<{ ok: boolean; id: string }> {
  return belajarRequest(
    "/api/admin/belajar/discussions/reply",
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

// Admin Manual Payments & Payment Settings
export function fetchAdminBelajarPayments(
  token: string
): Promise<{ items: BelajarPaymentItem[] }> {
  return belajarRequest("/api/admin/belajar/payments", {}, token);
}

export function reviewAdminBelajarPayment(
  token: string,
  paymentId: string,
  payload: { action: "approve" | "reject"; rejectionReason?: string }
): Promise<{ ok: boolean; status: string }> {
  return belajarRequest(
    `/api/admin/belajar/payments/${encodeURIComponent(paymentId)}/review`,
    { method: "PATCH", body: JSON.stringify(payload) },
    token
  );
}

export function updateAdminBelajarPaymentInfo(
  token: string,
  payload: BelajarPaymentInfo
): Promise<{ item: BelajarPaymentInfo }> {
  return belajarRequest(
    "/api/admin/belajar/payment-info",
    { method: "PUT", body: JSON.stringify(payload) },
    token
  );
}

// Admin User Management
export interface AdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  authProvider: "password" | "google" | "both" | string;
  isActive: boolean;
  enrolledCount: number;
  activeClassCount: number;
  certificateCount: number;
  pendingPaymentCount: number;
  totalPaidAmount: number;
  activeSessions: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetailResponse {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl: string;
    authProvider: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  };
  enrollments: {
    id: string;
    courseId: string;
    courseTitle: string;
    courseSlug: string;
    courseCategory: string;
    priceSnapshot: number;
    accessStatus: string;
    completedLessons: number;
    totalLessons: number;
    progressPercent: number;
    certificateCode: string;
    createdAt: string;
  }[];
  payments: BelajarPaymentItem[];
}

export function fetchAdminUsers(token: string): Promise<{ items: AdminUserSummary[] }> {
  return belajarRequest("/api/admin/belajar/users", {}, token);
}

export function fetchAdminUserDetail(
  token: string,
  userId: string
): Promise<AdminUserDetailResponse> {
  return belajarRequest(`/api/admin/belajar/users/${encodeURIComponent(userId)}`, {}, token);
}

export function createAdminUser(
  token: string,
  payload: { fullName: string; email: string; phone: string; password: string; isActive: boolean }
): Promise<{ item: { id: string } }> {
  return belajarRequest(
    "/api/admin/belajar/users",
    { method: "POST", body: JSON.stringify(payload) },
    token
  );
}

export function updateAdminUser(
  token: string,
  userId: string,
  payload: { fullName?: string; phone?: string; isActive?: boolean; newPassword?: string }
): Promise<{ ok: boolean }> {
  return belajarRequest(
    `/api/admin/belajar/users/${encodeURIComponent(userId)}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    token
  );
}

export function grantAdminUserCourseAccess(
  token: string,
  userId: string,
  courseId: string
): Promise<{ ok: boolean; courseTitle: string }> {
  return belajarRequest(
    `/api/admin/belajar/users/${encodeURIComponent(userId)}/enroll`,
    { method: "POST", body: JSON.stringify({ courseId }) },
    token
  );
}

export function deleteAdminUser(token: string, userId: string): Promise<{ ok: boolean }> {
  return belajarRequest(
    `/api/admin/belajar/users/${encodeURIComponent(userId)}`,
    { method: "DELETE" },
    token
  );
}
