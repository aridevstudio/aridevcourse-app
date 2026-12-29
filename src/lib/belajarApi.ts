import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  DEFAULT_BELAJAR_PAYMENT_INFO,
  SEED_BELAJAR_COURSES,
} from "../data/belajarSeed";
import { INSTRUCTORS } from "../data/instructors";
import { ApiError } from "./api";
import { allocateNextCertificateCode } from "./certificateApi";
import {
  OperationType,
  auth,
  compressImageDataUrl,
  db,
  generateSafeId,
  handleFirestoreError,
  slugify,
  toIsoString,
} from "./firebaseDb";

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
  averageRating?: number;
  reviewCount?: number;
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
  myReview?: {
    id: string;
    rating: number;
    comment: string;
    isPublished: boolean;
    updatedAt: string;
  } | null;
}

export interface BelajarCourseReview {
  id: string;
  courseId: string;
  courseTitle?: string;
  courseSlug?: string;
  studentId: string;
  studentName: string;
  studentAvatarUrl: string;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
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

export function isSafeDisplayUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseSafeVideoEmbed(
  url?: string
):
  | { kind: "iframe"; provider: "youtube" | "vimeo"; src: string }
  | { kind: "video"; provider: "direct"; src: string }
  | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    const ytParams = "rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=1&playsinline=1";
    const vimeoParams = "byline=0&portrait=0&title=0&badge=0&dnt=1&share=0";

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return {
          kind: "iframe",
          provider: "youtube",
          src: `https://www.youtube-nocookie.com/embed/${v}?${ytParams}`,
        };
      }
      if (parsed.pathname.startsWith("/embed/")) {
        const id = parsed.pathname.split("/embed/")[1]?.split("/")[0];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return {
            kind: "iframe",
            provider: "youtube",
            src: `https://www.youtube-nocookie.com/embed/${id}?${ytParams}`,
          };
        }
      }
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          kind: "iframe",
          provider: "youtube",
          src: `https://www.youtube-nocookie.com/embed/${id}?${ytParams}`,
        };
      }
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: "iframe",
          provider: "vimeo",
          src: `https://player.vimeo.com/video/${id}?${vimeoParams}`,
        };
      }
    }
    if (host === "player.vimeo.com" && parsed.pathname.startsWith("/video/")) {
      const base = `${parsed.origin}${parsed.pathname}`;
      return {
        kind: "iframe",
        provider: "vimeo",
        src: `${base}?${vimeoParams}`,
      };
    }
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { kind: "video", provider: "direct", src: parsed.toString() };
    }
  } catch {
    return null;
  }
  return null;
}

function enrollmentDocId(studentId: string, courseId: string): string {
  return `${studentId}__${courseId}`;
}

function progressDocId(studentId: string, lessonId: string): string {
  return `${studentId}__${lessonId}`;
}

function requireSignedInUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new ApiError("Silakan login dengan akun Google terlebih dahulu.", 401);
  }
  return uid;
}

function generateInvoiceCode(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `INV-ARIDEV-${ymd}-${rand}`;
}

async function findPublishedBelajarCourseDocBySlug(slug: string) {
  const snap = await getDocs(
    query(collection(db, "belajar_courses"), where("isPublished", "==", true), limit(100))
  );
  return snap.docs.find((d) => String(d.data()?.slug ?? "") === slug) ?? null;
}

async function getMentorMap(): Promise<
  Map<string, { name: string; role: string; photo: string }>
> {
  const map = new Map<string, { name: string; role: string; photo: string }>();
  for (const m of INSTRUCTORS) {
    map.set(m.id, { name: m.name, role: m.role, photo: m.photo });
  }
  try {
    const snap = await getDocs(query(collection(db, "mentors"), limit(50)));
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      map.set(d.id, {
        name: String(data.name ?? "Mentor ARIDEV"),
        role: String(data.role ?? "Praktisi"),
        photo: String(data.photo ?? ""),
      });
    }
  } catch {
    // Keep static mentor map fallback
  }
  return map;
}

function seedCoursesAsSummary(): BelajarCourseSummary[] {
  const defaultMentor = INSTRUCTORS[0];
  return SEED_BELAJAR_COURSES.map((c) => {
    const lessons = c.chapters.flatMap((ch) => ch.lessons);
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      category: c.category,
      level: c.level,
      thumbnail: c.thumbnail,
      trailerUrl: c.trailerUrl,
      price: c.price,
      totalDurationLabel: c.totalDurationLabel,
      tools: c.tools,
      outcomes: c.outcomes,
      instructorId: defaultMentor?.id ?? "",
      instructorName: defaultMentor?.name ?? "Tim Mentor ARIDEV",
      instructorRole: defaultMentor?.role ?? "Praktisi",
      instructorPhoto: defaultMentor?.photo ?? "",
      isFeatured: c.isFeatured,
      isPublished: c.isPublished,
      sortOrder: c.sortOrder,
      chapterCount: c.chapters.length,
      lessonCount: lessons.length,
      previewCount: lessons.filter((l) => l.isFreePreview).length,
      studentCount: 0,
    };
  });
}

// Public Catalog
export async function fetchBelajarCourses(): Promise<{ items: BelajarCourseSummary[] }> {
  try {
    const [coursesSnap, chaptersSnap, lessonsSnap, mentors, reviewsSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_courses"), where("isPublished", "==", true), limit(100))),
      getDocs(query(collection(db, "belajar_chapters"), limit(300))),
      getDocs(query(collection(db, "belajar_lessons"), limit(500))),
      getMentorMap(),
      getDocs(query(collection(db, "belajar_reviews"), where("isPublished", "==", true), limit(500))).catch(
        () => null
      ),
    ]);

    const ratingSums = new Map<string, number>();
    const ratingCounts = new Map<string, number>();
    if (reviewsSnap) {
      for (const rd of reviewsSnap.docs) {
        const r = rd.data();
        const cid = String(r.courseId ?? "");
        const val = Number(r.rating ?? 0);
        if (cid && val >= 1 && val <= 5) {
          ratingSums.set(cid, (ratingSums.get(cid) ?? 0) + val);
          ratingCounts.set(cid, (ratingCounts.get(cid) ?? 0) + 1);
        }
      }
    }

    if (coursesSnap.empty) {
      return { items: seedCoursesAsSummary() };
    }

    const chapterCounts = new Map<string, number>();
    for (const d of chaptersSnap.docs) {
      const cid = String(d.data().courseId ?? "");
      chapterCounts.set(cid, (chapterCounts.get(cid) ?? 0) + 1);
    }

    const lessonCounts = new Map<string, number>();
    const previewCounts = new Map<string, number>();
    for (const d of lessonsSnap.docs) {
      const data = d.data();
      const cid = String(data.courseId ?? "");
      lessonCounts.set(cid, (lessonCounts.get(cid) ?? 0) + 1);
      if (data.isFreePreview === true) {
        previewCounts.set(cid, (previewCounts.get(cid) ?? 0) + 1);
      }
    }

    const items: BelajarCourseSummary[] = coursesSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const instructorId = String(data.instructorId ?? "");
        const mentor = mentors.get(instructorId) ?? INSTRUCTORS[0];
        const revCount = ratingCounts.get(d.id) ?? 0;
        const avgRating = revCount > 0 ? Math.round(((ratingSums.get(d.id) ?? 0) / revCount) * 10) / 10 : 0;
        return {
          id: d.id,
          slug: String(data.slug ?? d.id),
          title: String(data.title ?? ""),
          subtitle: String(data.subtitle ?? ""),
          description: String(data.description ?? ""),
          category: String(data.category ?? "Vibe Coding & AI"),
          level: String(data.level ?? "Pemula"),
          thumbnail: String(data.thumbnail ?? ""),
          trailerUrl: String(data.trailerUrl ?? ""),
          price: Number(data.price ?? 0),
          totalDurationLabel: String(data.totalDurationLabel ?? ""),
          tools: Array.isArray(data.tools) ? (data.tools as string[]) : [],
          outcomes: Array.isArray(data.outcomes) ? (data.outcomes as string[]) : [],
          instructorId,
          instructorName: mentor?.name ?? "Tim Mentor ARIDEV",
          instructorRole: mentor?.role ?? "Praktisi",
          instructorPhoto: mentor?.photo ?? "",
          isFeatured: Boolean(data.isFeatured),
          isPublished: data.isPublished !== false,
          sortOrder: Number(data.sortOrder ?? 0),
          chapterCount: chapterCounts.get(d.id) ?? 0,
          lessonCount: lessonCounts.get(d.id) ?? 0,
          previewCount: previewCounts.get(d.id) ?? 0,
          studentCount: 0,
          averageRating: avgRating,
          reviewCount: revCount,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "belajar_courses");
  }
}

export async function fetchBelajarCourseBySlug(
  slug: string,
  _token?: string | null
): Promise<{ item: BelajarCourseDetail }> {
  try {
    const [courseDoc, mentors] = await Promise.all([
      findPublishedBelajarCourseDocBySlug(slug),
      getMentorMap(),
    ]);

    if (!courseDoc) {
      // Fallback to static seed course when Firestore isn't seeded yet
      const seedCourse = SEED_BELAJAR_COURSES.find((c) => c.slug === slug);
      if (!seedCourse) {
        throw new ApiError("Kelas video tidak ditemukan.", 404);
      }
      const mentor = INSTRUCTORS[0];
      const chapters: BelajarChapter[] = seedCourse.chapters.map((ch, ci) => ({
        id: ch.id,
        courseId: seedCourse.id,
        title: ch.title,
        sortOrder: ci + 1,
        lessons: ch.lessons.map((l, li) => ({
          id: l.id,
          chapterId: ch.id,
          title: l.title,
          summary: l.summary,
          videoUrl: l.isFreePreview ? l.videoUrl : "",
          durationLabel: l.durationLabel,
          durationSeconds: l.durationSeconds,
          isFreePreview: l.isFreePreview,
          isUnlocked: l.isFreePreview,
          resources: l.isFreePreview ? l.resources : [],
          sortOrder: li + 1,
          isCompleted: false,
          note: "",
        })),
      }));
      const flat = chapters.flatMap((c) => c.lessons);
      return {
        item: {
          id: seedCourse.id,
          slug: seedCourse.slug,
          title: seedCourse.title,
          subtitle: seedCourse.subtitle,
          description: seedCourse.description,
          category: seedCourse.category,
          level: seedCourse.level,
          thumbnail: seedCourse.thumbnail,
          trailerUrl: seedCourse.trailerUrl,
          price: seedCourse.price,
          totalDurationLabel: seedCourse.totalDurationLabel,
          tools: seedCourse.tools,
          outcomes: seedCourse.outcomes,
          instructorId: mentor?.id ?? "",
          instructorName: mentor?.name ?? "Tim Mentor ARIDEV",
          instructorRole: mentor?.role ?? "Praktisi",
          instructorPhoto: mentor?.photo ?? "",
          isFeatured: seedCourse.isFeatured,
          isPublished: true,
          sortOrder: seedCourse.sortOrder,
          chapterCount: chapters.length,
          lessonCount: flat.length,
          previewCount: flat.filter((l) => l.isFreePreview).length,
          studentCount: 0,
          chapters,
          enrollment: null,
          hasFullAccess: false,
          completedLessons: 0,
          progressPercent: 0,
        },
      };
    }

    const courseData = courseDoc.data() as Record<string, unknown>;
    const courseId = courseDoc.id;

    const uid = auth.currentUser?.uid ?? null;
    const [chaptersSnap, lessonsSnap, enrollmentSnap, progressSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_chapters"), where("courseId", "==", courseId), limit(100))),
      getDocs(query(collection(db, "belajar_lessons"), where("courseId", "==", courseId), limit(300))),
      uid ? getDoc(doc(db, "belajar_enrollments", enrollmentDocId(uid, courseId))) : Promise.resolve(null),
      uid
        ? getDocs(
            query(
              collection(db, "belajar_progress"),
              where("studentId", "==", uid),
              where("courseId", "==", courseId),
              limit(300)
            )
          )
        : Promise.resolve(null),
    ]);

    const enrollment: BelajarEnrollmentInfo | null =
      enrollmentSnap && enrollmentSnap.exists()
        ? {
            id: enrollmentSnap.id,
            accessStatus: String(enrollmentSnap.data()?.accessStatus ?? "menunggu_konfirmasi") as
              | "aktif"
              | "menunggu_konfirmasi"
              | "dibatalkan",
            priceSnapshot: Number(enrollmentSnap.data()?.priceSnapshot ?? 0),
            lastLessonId: String(enrollmentSnap.data()?.lastLessonId ?? ""),
            certificateCode: String(enrollmentSnap.data()?.certificateCode ?? ""),
            completedAt: (enrollmentSnap.data()?.completedAt as string | null) ?? null,
          }
        : null;

    const hasFullAccess = enrollment?.accessStatus === "aktif";

    const progressMap = new Map<string, { isCompleted: boolean; note: string }>();
    if (progressSnap) {
      for (const pd of progressSnap.docs) {
        const pdata = pd.data();
        progressMap.set(String(pdata.lessonId ?? ""), {
          isCompleted: Boolean(pdata.isCompleted),
          note: String(pdata.note ?? ""),
        });
      }
    }

    // Load protected video URLs only for unlocked lessons
    const rawLessons = lessonsSnap.docs
      .map((d): Record<string, unknown> & { id: string } => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      }))
      .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0));

    const mediaMap = new Map<string, { videoUrl: string; resources: BelajarResource[] }>();
    await Promise.all(
      rawLessons.map(async (l) => {
        const isFree = Boolean(l.isFreePreview);
        if (!isFree && !hasFullAccess) return;
        try {
          const ms = await getDoc(doc(db, "belajar_lesson_media", String(l.id)));
          if (ms.exists()) {
            const md = ms.data();
            mediaMap.set(String(l.id), {
              videoUrl: String(md.videoUrl ?? ""),
              resources: Array.isArray(md.resources)
                ? (md.resources as BelajarResource[])
                : [],
            });
          }
        } catch {
          // If Firestore denies access, lesson remains locked gracefully
        }
      })
    );

    const lessonsByChapter = new Map<string, BelajarLesson[]>();
    let totalLessons = 0;
    let completedLessons = 0;
    let previewCount = 0;

    for (const l of rawLessons) {
      const lid = String(l.id);
      const chId = String(l.chapterId ?? "");
      const isFree = Boolean(l.isFreePreview);
      const isUnlocked = isFree || hasFullAccess;
      const prog = progressMap.get(lid);
      const media = mediaMap.get(lid);
      if (isFree) previewCount += 1;
      totalLessons += 1;
      if (prog?.isCompleted) completedLessons += 1;

      const list = lessonsByChapter.get(chId) ?? [];
      list.push({
        id: lid,
        chapterId: chId,
        title: String(l.title ?? ""),
        summary: String(l.summary ?? ""),
        videoUrl: isUnlocked ? media?.videoUrl ?? "" : "",
        durationLabel: String(l.durationLabel ?? "08:00"),
        durationSeconds: Number(l.durationSeconds ?? 0),
        isFreePreview: isFree,
        isUnlocked,
        resources: isUnlocked ? media?.resources ?? [] : [],
        sortOrder: Number(l.sortOrder ?? 0),
        isCompleted: Boolean(prog?.isCompleted),
        note: prog?.note ?? "",
      });
      lessonsByChapter.set(chId, list);
    }

    const chapters: BelajarChapter[] = chaptersSnap.docs
      .map((cd) => {
        const chData = cd.data() as Record<string, unknown>;
        return {
          id: cd.id,
          courseId,
          title: String(chData.title ?? ""),
          sortOrder: Number(chData.sortOrder ?? 0),
          lessons: lessonsByChapter.get(cd.id) ?? [],
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const instructorId = String(courseData.instructorId ?? "");
    const mentor = mentors.get(instructorId) ?? INSTRUCTORS[0];
    const progressPercent =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return {
      item: {
        id: courseId,
        slug: String(courseData.slug ?? slug),
        title: String(courseData.title ?? ""),
        subtitle: String(courseData.subtitle ?? ""),
        description: String(courseData.description ?? ""),
        category: String(courseData.category ?? "Vibe Coding & AI"),
        level: String(courseData.level ?? "Pemula"),
        thumbnail: String(courseData.thumbnail ?? ""),
        trailerUrl: String(courseData.trailerUrl ?? ""),
        price: Number(courseData.price ?? 0),
        totalDurationLabel: String(courseData.totalDurationLabel ?? ""),
        tools: Array.isArray(courseData.tools) ? (courseData.tools as string[]) : [],
        outcomes: Array.isArray(courseData.outcomes) ? (courseData.outcomes as string[]) : [],
        instructorId,
        instructorName: mentor?.name ?? "Tim Mentor ARIDEV",
        instructorRole: mentor?.role ?? "Praktisi",
        instructorPhoto: mentor?.photo ?? "",
        isFeatured: Boolean(courseData.isFeatured),
        isPublished: courseData.isPublished !== false,
        sortOrder: Number(courseData.sortOrder ?? 0),
        chapterCount: chapters.length,
        lessonCount: totalLessons,
        previewCount,
        studentCount: 0,
        chapters,
        enrollment,
        hasFullAccess,
        completedLessons,
        progressPercent,
      },
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.GET, `belajar_courses/${slug}`);
  }
}

export async function fetchLessonDiscussions(
  slug: string,
  lessonId: string
): Promise<{ items: BelajarDiscussionItem[] }> {
  try {
    const courseDoc = await findPublishedBelajarCourseDocBySlug(slug);
    if (!courseDoc) return { items: [] };
    const courseId = courseDoc.id;
    const snap = await getDocs(
      query(
        collection(db, "belajar_discussions"),
        where("courseId", "==", courseId),
        where("lessonId", "==", lessonId),
        limit(100)
      )
    );
    const items = snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          courseId: String(data.courseId ?? ""),
          lessonId: String(data.lessonId ?? ""),
          authorType: String(data.authorType ?? "student"),
          authorName: String(data.authorName ?? "Siswa"),
          body: String(data.body ?? ""),
          parentId: (data.parentId as string | null) ?? null,
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "belajar_discussions");
  }
}

export async function postLessonDiscussion(
  _token: string,
  slug: string,
  lessonId: string,
  payload: { body: string; parentId?: string | null }
): Promise<{ item: BelajarDiscussionItem }> {
  const uid = requireSignedInUid();
  const bodyText = payload.body.trim().slice(0, 3000);
  if (!bodyText) throw new ApiError("Pertanyaan atau komentar tidak boleh kosong.", 400);

  const courseDoc = await findPublishedBelajarCourseDocBySlug(slug);
  if (!courseDoc) throw new ApiError("Kelas tidak ditemukan.", 404);
  const courseId = courseDoc.id;

  const studentSnap = await getDoc(doc(db, "belajar_students", uid));
  const authorName = studentSnap.exists()
    ? String(studentSnap.data()?.fullName ?? auth.currentUser?.displayName ?? "Siswa")
    : auth.currentUser?.displayName ?? "Siswa";

  const id = generateSafeId("disc");
  try {
    await setDoc(doc(db, "belajar_discussions", id), {
      id,
      courseId,
      lessonId,
      authorType: "student",
      authorName: authorName.slice(0, 160),
      studentId: uid,
      body: bodyText,
      parentId: payload.parentId || null,
      createdAt: serverTimestamp(),
    });
    return {
      item: {
        id,
        courseId,
        lessonId,
        authorType: "student",
        authorName,
        body: bodyText,
        parentId: payload.parentId || null,
        createdAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `belajar_discussions/${id}`);
  }
}

// Student Auth (Firebase Auth Google SSO + Firestore student profile)
export async function syncGoogleStudentToFirestore(profile: {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  const ref = doc(db, "belajar_students", profile.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      if (data.isActive === false) {
        throw new ApiError(
          "Akun Anda sedang dinonaktifkan oleh admin. Hubungi admin ARIDEV untuk mengaktifkan kembali.",
          403
        );
      }
      const student: BelajarStudent = {
        id: profile.uid,
        fullName: String(data.fullName ?? profile.displayName),
        email: String(data.email ?? profile.email),
        phone: String(data.phone ?? ""),
        avatarUrl: String(data.avatarUrl || profile.photoURL || ""),
        authProvider: String(data.authProvider ?? "google"),
      };
      return {
        token: profile.uid,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        student,
      };
    }

    await setDoc(ref, {
      id: profile.uid,
      fullName: (profile.displayName || "Siswa ARIDEV").slice(0, 160),
      email: profile.email.toLowerCase().slice(0, 200),
      phone: "",
      avatarUrl: (profile.photoURL || "").slice(0, 600),
      authProvider: "google",
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      token: profile.uid,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      student: {
        id: profile.uid,
        fullName: profile.displayName || "Siswa ARIDEV",
        email: profile.email.toLowerCase(),
        phone: "",
        avatarUrl: profile.photoURL || "",
        authProvider: "google",
      },
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `belajar_students/${profile.uid}`);
  }
}

export async function loginBelajarWithGoogle(
  _accessToken: string
): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new ApiError("Sesi login Google tidak ditemukan. Silakan coba lagi.", 401);
  }
  return syncGoogleStudentToFirestore({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || "Siswa ARIDEV",
    photoURL: user.photoURL || "",
  });
}

export async function registerBelajarStudent(_payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  throw new ApiError(
    "Pendaftaran saat ini menggunakan akun Google. Klik tombol Daftar dengan Google di atas.",
    400
  );
}

export async function loginBelajarStudent(_payload: {
  email: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; student: BelajarStudent }> {
  throw new ApiError(
    "Login saat ini menggunakan akun Google. Klik tombol Masuk dengan Google di atas.",
    400
  );
}

export async function updateMyBelajarProfile(
  _token: string,
  payload: { fullName: string; phone: string }
): Promise<{ student: BelajarStudent }> {
  const uid = requireSignedInUid();
  const fullName = payload.fullName.trim().slice(0, 160);
  const phone = payload.phone.trim().slice(0, 40);
  if (fullName.length < 2) throw new ApiError("Nama lengkap minimal 2 karakter.", 400);

  const ref = doc(db, "belajar_students", uid);
  try {
    await updateDoc(ref, {
      fullName,
      phone,
      updatedAt: serverTimestamp(),
    });
    const snap = await getDoc(ref);
    const data = snap.data() ?? {};
    return {
      student: {
        id: uid,
        fullName: String(data.fullName ?? fullName),
        email: String(data.email ?? auth.currentUser?.email ?? ""),
        phone: String(data.phone ?? phone),
        avatarUrl: String(data.avatarUrl ?? ""),
        authProvider: String(data.authProvider ?? "google"),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `belajar_students/${uid}`);
  }
}

export async function logoutBelajarStudent(_token: string): Promise<{ ok: boolean }> {
  return { ok: true };
}

// Payment Info & Student Payments
export async function fetchBelajarPaymentInfo(): Promise<{ item: BelajarPaymentInfo }> {
  try {
    const snap = await getDoc(doc(db, "site_settings", "belajar_payment_info"));
    if (!snap.exists()) {
      return { item: DEFAULT_BELAJAR_PAYMENT_INFO };
    }
    const stored = (snap.data()?.data ?? {}) as Partial<BelajarPaymentInfo>;
    return {
      item: {
        instructions: stored.instructions ?? DEFAULT_BELAJAR_PAYMENT_INFO.instructions,
        accounts: Array.isArray(stored.accounts) ? stored.accounts : [],
        qrisImageUrl: stored.qrisImageUrl ?? "",
        whatsappConfirmNote:
          stored.whatsappConfirmNote ?? DEFAULT_BELAJAR_PAYMENT_INFO.whatsappConfirmNote,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, "site_settings/belajar_payment_info");
  }
}

export async function fetchMyBelajarPayments(
  _token: string
): Promise<{ items: BelajarPaymentItem[] }> {
  const uid = requireSignedInUid();
  try {
    const [paySnap, coursesSnap, studentSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_payments"), where("studentId", "==", uid), limit(100))),
      getDocs(query(collection(db, "belajar_courses"), where("isPublished", "==", true), limit(100))),
      getDoc(doc(db, "belajar_students", uid)),
    ]);

    const courseMap = new Map<string, Record<string, unknown>>();
    for (const c of coursesSnap.docs) {
      courseMap.set(c.id, c.data() as Record<string, unknown>);
    }
    const st = studentSnap.exists() ? studentSnap.data() : {};

    const items: BelajarPaymentItem[] = paySnap.docs
      .map((d) => {
        const p = d.data() as Record<string, unknown>;
        const c = courseMap.get(String(p.courseId ?? "")) ?? {};
        return {
          id: d.id,
          invoiceCode: String(p.invoiceCode ?? ""),
          enrollmentId: String(p.enrollmentId ?? ""),
          studentId: uid,
          studentName: String(st.fullName ?? ""),
          studentEmail: String(st.email ?? ""),
          studentPhone: String(st.phone ?? ""),
          courseId: String(p.courseId ?? ""),
          courseTitle: String(c.title ?? "Kelas Video"),
          courseSlug: String(c.slug ?? ""),
          courseThumbnail: String(c.thumbnail ?? ""),
          amount: Number(p.amount ?? 0),
          paymentMethod: String(p.paymentMethod ?? "Transfer Bank"),
          senderName: String(p.senderName ?? ""),
          senderBank: String(p.senderBank ?? ""),
          transferDate: String(p.transferDate ?? ""),
          notes: String(p.notes ?? ""),
          hasProof: Boolean(p.hasProof),
          proofMime: String(p.proofMime ?? ""),
          proofOriginalName: String(p.proofOriginalName ?? ""),
          status: String(p.status ?? "menunggu_pembayaran"),
          rejectionReason: String(p.rejectionReason ?? ""),
          reviewedBy: (p.reviewedBy as string | null) ?? null,
          reviewedAt: (p.reviewedAt as string | null) ?? null,
          createdAt: toIsoString(p.createdAt),
          updatedAt: toIsoString(p.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "belajar_payments");
  }
}

export async function uploadPaymentProof(
  _token: string,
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
  const uid = requireSignedInUid();
  let finalDataUrl = payload.dataUrl;
  let finalMime: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

  if (/^data:image\/(jpeg|png|webp);base64,/i.test(payload.dataUrl)) {
    const compressed = await compressImageDataUrl(payload.dataUrl, 1200, 420_000);
    finalDataUrl = compressed.dataUrl;
    finalMime = compressed.mime;
  } else if (/^data:application\/pdf;base64,/i.test(payload.dataUrl)) {
    if (payload.dataUrl.length > 820_000) {
      throw new ApiError(
        "Ukuran berkas PDF melebihi batas penyimpanan cloud (maks. ~600 KB). Kompres PDF atau unggah foto/tangkapan layar JPG/PNG.",
        400
      );
    }
    finalMime = "application/pdf";
  } else {
    throw new ApiError("Format bukti transfer tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.", 400);
  }

  try {
    const payRef = doc(db, "belajar_payments", paymentId);
    const paySnap = await getDoc(payRef);
    if (!paySnap.exists()) throw new ApiError("Tagihan tidak ditemukan.", 404);

    const batch = writeBatch(db);
    batch.set(doc(db, "belajar_payment_proofs", paymentId), {
      paymentId,
      studentId: uid,
      mime: finalMime,
      originalName: (payload.fileName || "bukti-transfer").slice(0, 200),
      dataUrl: finalDataUrl,
      updatedAt: serverTimestamp(),
    });
    batch.update(payRef, {
      paymentMethod: (payload.paymentMethod || "Transfer Bank").slice(0, 80),
      senderName: payload.senderName.trim().slice(0, 160),
      senderBank: payload.senderBank.trim().slice(0, 100),
      transferDate: payload.transferDate.trim().slice(0, 40),
      notes: payload.notes.trim().slice(0, 1000),
      hasProof: true,
      proofMime: finalMime,
      proofOriginalName: (payload.fileName || "bukti-transfer").slice(0, 200),
      status: "menunggu_verifikasi",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const list = await fetchMyBelajarPayments(_token);
    const updatedItem = list.items.find((i) => i.id === paymentId);
    if (!updatedItem) throw new ApiError("Gagal memuat status tagihan terbaru.", 500);
    return {
      item: updatedItem,
      message: "Bukti pembayaran berhasil dikirim. Menunggu verifikasi admin.",
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `belajar_payments/${paymentId}`);
  }
}

export async function fetchAuthorizedProofBlob(
  urlOrPaymentId: string,
  _token: string
): Promise<{ objectUrl: string; mime: string }> {
  const raw = urlOrPaymentId.trim();
  if (raw.startsWith("event-ticket-proof://")) {
    const ticketId = decodeURIComponent(raw.slice("event-ticket-proof://".length));
    const { fetchAuthorizedEventTicketProofBlob } = await import("./eventTicketApi");
    return fetchAuthorizedEventTicketProofBlob(ticketId);
  }
  let paymentId = raw;
  const match = paymentId.match(/\/payments\/([^/]+)\/proof/);
  if (match?.[1]) {
    paymentId = decodeURIComponent(match[1]);
  }
  try {
    const snap = await getDoc(doc(db, "belajar_payment_proofs", paymentId));
    if (!snap.exists()) {
      throw new ApiError("Bukti pembayaran belum diunggah atau tidak ditemukan.", 404);
    }
    const data = snap.data();
    const dataUrl = String(data.dataUrl ?? "");
    const mime = String(data.mime ?? "image/jpeg");
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return { objectUrl: URL.createObjectURL(blob), mime };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.GET, `belajar_payment_proofs/${paymentId}`);
  }
}

// Student Workspace
export async function fetchMyBelajarEnrollments(
  _token: string
): Promise<{ items: BelajarMyEnrollmentItem[] }> {
  const uid = requireSignedInUid();
  try {
    const [enrSnap, coursesSnap, lessonsSnap, progSnap, paySnap, reviewsSnap, mentors] =
      await Promise.all([
        getDocs(query(collection(db, "belajar_enrollments"), where("studentId", "==", uid), limit(100))),
        getDocs(query(collection(db, "belajar_courses"), where("isPublished", "==", true), limit(100))),
        getDocs(query(collection(db, "belajar_lessons"), limit(500))),
        getDocs(query(collection(db, "belajar_progress"), where("studentId", "==", uid), limit(500))),
        getDocs(query(collection(db, "belajar_payments"), where("studentId", "==", uid), limit(100))),
        getDocs(query(collection(db, "belajar_reviews"), where("studentId", "==", uid), limit(100))).catch(
          () => null
        ),
        getMentorMap(),
      ]);

    const myReviewMap = new Map<
      string,
      { id: string; rating: number; comment: string; isPublished: boolean; updatedAt: string }
    >();
    if (reviewsSnap) {
      for (const rd of reviewsSnap.docs) {
        const r = rd.data() as Record<string, unknown>;
        const cid = String(r.courseId ?? "");
        if (cid) {
          myReviewMap.set(cid, {
            id: rd.id,
            rating: Number(r.rating ?? 5),
            comment: String(r.comment ?? ""),
            isPublished: r.isPublished === true,
            updatedAt: toIsoString(r.updatedAt),
          });
        }
      }
    }

    const courseMap = new Map<string, Record<string, unknown>>();
    for (const c of coursesSnap.docs) courseMap.set(c.id, c.data() as Record<string, unknown>);

    const lessonCounts = new Map<string, number>();
    for (const l of lessonsSnap.docs) {
      const cid = String(l.data().courseId ?? "");
      lessonCounts.set(cid, (lessonCounts.get(cid) ?? 0) + 1);
    }

    const doneCounts = new Map<string, number>();
    for (const p of progSnap.docs) {
      if (p.data().isCompleted === true) {
        const cid = String(p.data().courseId ?? "");
        doneCounts.set(cid, (doneCounts.get(cid) ?? 0) + 1);
      }
    }

    const latestPayByCourse = new Map<string, Record<string, unknown> & { id: string }>();
    paySnap.docs
      .map((d): Record<string, unknown> & { id: string } => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      }))
      .sort((a, b) => toIsoString(b.createdAt).localeCompare(toIsoString(a.createdAt)))
      .forEach((p) => {
        const cid = String(p.courseId ?? "");
        if (!latestPayByCourse.has(cid)) {
          latestPayByCourse.set(cid, p);
        }
      });

    const items: BelajarMyEnrollmentItem[] = enrSnap.docs
      .map((d) => {
        const e = d.data() as Record<string, unknown>;
        const cid = String(e.courseId ?? "");
        const c = courseMap.get(cid) ?? {};
        const total = lessonCounts.get(cid) ?? 0;
        const completed = doneCounts.get(cid) ?? 0;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        const mentor = mentors.get(String(c.instructorId ?? "")) ?? INSTRUCTORS[0];
        const pay = latestPayByCourse.get(cid);
        return {
          id: d.id,
          courseId: cid,
          courseSlug: String(c.slug ?? ""),
          courseTitle: String(c.title ?? "Kelas Video"),
          courseCategory: String(c.category ?? ""),
          courseLevel: String(c.level ?? "Pemula"),
          courseThumbnail: String(c.thumbnail ?? ""),
          totalDurationLabel: String(c.totalDurationLabel ?? ""),
          instructorName: mentor?.name ?? "Tim Mentor ARIDEV",
          priceSnapshot: Number(e.priceSnapshot ?? 0),
          accessStatus: String(e.accessStatus ?? "menunggu_konfirmasi") as
            | "aktif"
            | "menunggu_konfirmasi"
            | "dibatalkan",
          lastLessonId: String(e.lastLessonId ?? ""),
          totalLessons: total,
          completedLessons: completed,
          progressPercent: pct,
          certificateCode: String(e.certificateCode ?? ""),
          completedAt: (e.completedAt as string | null) ?? null,
          createdAt: toIsoString(e.createdAt),
          latestPaymentId: pay?.id,
          latestInvoiceCode: pay ? String(pay.invoiceCode ?? "") : undefined,
          latestPaymentStatus: pay ? String(pay.status ?? "") : undefined,
          latestRejectionReason: pay ? String(pay.rejectionReason ?? "") : undefined,
          myReview: myReviewMap.get(cid) ?? null,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "belajar_enrollments");
  }
}

export async function enrollBelajarCourse(
  _token: string,
  courseId: string
): Promise<{
  id: string;
  accessStatus: "aktif" | "menunggu_konfirmasi" | "dibatalkan";
  priceSnapshot: number;
  paymentId?: string;
  invoiceCode?: string;
  message: string;
}> {
  const uid = requireSignedInUid();
  try {
    const courseSnap = await getDoc(doc(db, "belajar_courses", courseId));
    if (!courseSnap.exists()) {
      throw new ApiError(
        "Kelas belum disinkronkan ke Firestore. Admin perlu menekan tombol Sinkronkan Data Awal di /admin terlebih dahulu.",
        404
      );
    }
    const price = Number(courseSnap.data()?.price ?? 0);
    const eid = enrollmentDocId(uid, courseId);
    const existingEnr = await getDoc(doc(db, "belajar_enrollments", eid));

    if (existingEnr.exists()) {
      const status = String(existingEnr.data()?.accessStatus ?? "menunggu_konfirmasi") as
        | "aktif"
        | "menunggu_konfirmasi"
        | "dibatalkan";
      return {
        id: eid,
        accessStatus: status,
        priceSnapshot: Number(existingEnr.data()?.priceSnapshot ?? price),
        message:
          status === "aktif"
            ? "Anda sudah terdaftar aktif di kelas ini."
            : "Pendaftaran Anda sedang menunggu pembayaran/verifikasi admin.",
      };
    }

    const isFree = price <= 0;
    const accessStatus = isFree ? "aktif" : "menunggu_konfirmasi";

    const batch = writeBatch(db);
    batch.set(doc(db, "belajar_enrollments", eid), {
      id: eid,
      studentId: uid,
      courseId,
      priceSnapshot: price,
      accessStatus,
      lastLessonId: "",
      certificateCode: "",
      completedAt: null,
      adminNotes: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    let paymentId: string | undefined;
    let invoiceCode: string | undefined;

    if (!isFree) {
      paymentId = generateSafeId("pay");
      invoiceCode = generateInvoiceCode();
      batch.set(doc(db, "belajar_payments", paymentId), {
        id: paymentId,
        invoiceCode,
        enrollmentId: eid,
        studentId: uid,
        courseId,
        amount: price,
        paymentMethod: "Transfer Bank",
        senderName: "",
        senderBank: "",
        transferDate: "",
        notes: "",
        hasProof: false,
        proofMime: "",
        proofOriginalName: "",
        status: "menunggu_pembayaran",
        rejectionReason: "",
        reviewedBy: null,
        reviewedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      id: eid,
      accessStatus,
      priceSnapshot: price,
      paymentId,
      invoiceCode,
      message: isFree
        ? "Berhasil bergabung! Seluruh materi video kini terbuka."
        : `Tagihan ${invoiceCode} dibuat. Silakan upload bukti transfer di Dashboard Belajar.`,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, "belajar_enrollments");
  }
}

export async function toggleLessonComplete(
  _token: string,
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
  const uid = requireSignedInUid();
  try {
    const courseDoc = await findPublishedBelajarCourseDocBySlug(slug);
    if (!courseDoc) throw new ApiError("Kelas tidak ditemukan.", 404);
    const courseId = courseDoc.id;
    const pid = progressDocId(uid, lessonId);
    const pRef = doc(db, "belajar_progress", pid);
    const existingProg = await getDoc(pRef);

    if (existingProg.exists()) {
      await updateDoc(pRef, {
        isCompleted: completed,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(pRef, {
        id: pid,
        studentId: uid,
        courseId,
        lessonId,
        isCompleted: completed,
        note: "",
        updatedAt: serverTimestamp(),
      });
    }

    const [lessonsSnap, progSnap, enrSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_lessons"), where("courseId", "==", courseId), limit(300))),
      getDocs(
        query(
          collection(db, "belajar_progress"),
          where("studentId", "==", uid),
          where("courseId", "==", courseId),
          limit(300)
        )
      ),
      getDoc(doc(db, "belajar_enrollments", enrollmentDocId(uid, courseId))),
    ]);

    const totalLessons = lessonsSnap.size;
    const completedLessons = progSnap.docs.filter((d) => d.data().isCompleted === true).length;
    const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    let certificateCode = enrSnap.exists() ? String(enrSnap.data()?.certificateCode ?? "") : "";
    if (enrSnap.exists() && enrSnap.data()?.accessStatus === "aktif") {
      const updates: Record<string, unknown> = {
        lastLessonId: lessonId,
        updatedAt: serverTimestamp(),
      };
      if (percent === 100 && !certificateCode) {
        const completedIso = new Date().toISOString();
        const courseTitle = String(courseDoc.data()?.title ?? "Kelas Video");
        certificateCode = await allocateNextCertificateCode(courseTitle, completedIso);
        updates.certificateCode = certificateCode;
        updates.completedAt = completedIso;
      }
      await updateDoc(doc(db, "belajar_enrollments", enrollmentDocId(uid, courseId)), updates);
    }

    return {
      ok: true,
      isCompleted: completed,
      totalLessons,
      completedLessons,
      percent,
      certificateCode,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, "belajar_progress");
  }
}

export async function saveLessonNote(
  _token: string,
  slug: string,
  lessonId: string,
  note: string
): Promise<{ ok: boolean; note: string }> {
  const uid = requireSignedInUid();
  const safeNote = note.slice(0, 4000);
  try {
    const courseDoc = await findPublishedBelajarCourseDocBySlug(slug);
    if (!courseDoc) throw new ApiError("Kelas tidak ditemukan.", 404);
    const courseId = courseDoc.id;
    const pid = progressDocId(uid, lessonId);
    const pRef = doc(db, "belajar_progress", pid);
    const existingProg = await getDoc(pRef);
    if (existingProg.exists()) {
      await updateDoc(pRef, {
        note: safeNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(pRef, {
        id: pid,
        studentId: uid,
        courseId,
        lessonId,
        isCompleted: false,
        note: safeNote,
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true, note: safeNote };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, "belajar_progress");
  }
}

// Admin LMS Course & Curriculum Management
export async function fetchAdminBelajarCourses(
  _token: string
): Promise<{ items: AdminBelajarCourse[] }> {
  try {
    const [coursesSnap, chaptersSnap, lessonsSnap, mediaSnap, mentors] = await Promise.all([
      getDocs(query(collection(db, "belajar_courses"), limit(100))),
      getDocs(query(collection(db, "belajar_chapters"), limit(300))),
      getDocs(query(collection(db, "belajar_lessons"), limit(500))),
      getDocs(query(collection(db, "belajar_lesson_media"), limit(500))),
      getMentorMap(),
    ]);

    const mediaMap = new Map<string, { videoUrl: string; resources: BelajarResource[] }>();
    for (const md of mediaSnap.docs) {
      const m = md.data();
      mediaMap.set(md.id, {
        videoUrl: String(m.videoUrl ?? ""),
        resources: Array.isArray(m.resources) ? (m.resources as BelajarResource[]) : [],
      });
    }

    const lessonsByCh = new Map<string, BelajarLesson[]>();
    for (const ld of lessonsSnap.docs) {
      const l = ld.data() as Record<string, unknown>;
      const chId = String(l.chapterId ?? "");
      const media = mediaMap.get(ld.id);
      const list = lessonsByCh.get(chId) ?? [];
      list.push({
        id: ld.id,
        chapterId: chId,
        title: String(l.title ?? ""),
        summary: String(l.summary ?? ""),
        videoUrl: media?.videoUrl ?? "",
        durationLabel: String(l.durationLabel ?? "08:00"),
        durationSeconds: Number(l.durationSeconds ?? 0),
        isFreePreview: Boolean(l.isFreePreview),
        isUnlocked: true,
        resources: media?.resources ?? [],
        sortOrder: Number(l.sortOrder ?? 0),
        isCompleted: false,
        note: "",
      });
      lessonsByCh.set(chId, list);
    }

    const chByCourse = new Map<string, BelajarChapter[]>();
    for (const cd of chaptersSnap.docs) {
      const c = cd.data() as Record<string, unknown>;
      const cid = String(c.courseId ?? "");
      const ls = (lessonsByCh.get(cd.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
      const list = chByCourse.get(cid) ?? [];
      list.push({
        id: cd.id,
        courseId: cid,
        title: String(c.title ?? ""),
        sortOrder: Number(c.sortOrder ?? 0),
        lessons: ls,
      });
      chByCourse.set(cid, list);
    }

    const items: AdminBelajarCourse[] = coursesSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const chapters = (chByCourse.get(d.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
        const flat = chapters.flatMap((c) => c.lessons);
        const mentor = mentors.get(String(data.instructorId ?? "")) ?? INSTRUCTORS[0];
        return {
          id: d.id,
          slug: String(data.slug ?? d.id),
          title: String(data.title ?? ""),
          subtitle: String(data.subtitle ?? ""),
          description: String(data.description ?? ""),
          category: String(data.category ?? "Vibe Coding & AI"),
          level: String(data.level ?? "Pemula"),
          thumbnail: String(data.thumbnail ?? ""),
          trailerUrl: String(data.trailerUrl ?? ""),
          price: Number(data.price ?? 0),
          totalDurationLabel: String(data.totalDurationLabel ?? ""),
          tools: Array.isArray(data.tools) ? (data.tools as string[]) : [],
          outcomes: Array.isArray(data.outcomes) ? (data.outcomes as string[]) : [],
          instructorId: String(data.instructorId ?? ""),
          instructorName: mentor?.name ?? "Tim Mentor ARIDEV",
          instructorRole: mentor?.role ?? "Praktisi",
          instructorPhoto: mentor?.photo ?? "",
          isFeatured: Boolean(data.isFeatured),
          isPublished: data.isPublished !== false,
          sortOrder: Number(data.sortOrder ?? 0),
          chapterCount: chapters.length,
          lessonCount: flat.length,
          previewCount: flat.filter((l) => l.isFreePreview).length,
          studentCount: 0,
          chapters,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admin/belajar_courses");
  }
}

export async function createAdminBelajarCourse(
  _token: string,
  payload: Record<string, unknown>
): Promise<{ item: AdminBelajarCourse }> {
  const id = generateSafeId("bcrs");
  const title = String(payload.title ?? "").trim().slice(0, 200);
  const slug = slugify(String(payload.slug ?? title)) || id;
  const docData = {
    id,
    slug,
    title,
    subtitle: String(payload.subtitle ?? "").slice(0, 500),
    description: String(payload.description ?? "").slice(0, 8000),
    category: String(payload.category ?? "Vibe Coding & AI").slice(0, 100),
    level: String(payload.level ?? "Pemula").slice(0, 60),
    thumbnail: String(payload.thumbnail ?? "").slice(0, 600000),
    trailerUrl: String(payload.trailerUrl ?? "").slice(0, 500),
    price: Math.max(0, Number(payload.price ?? 0)),
    totalDurationLabel: String(payload.totalDurationLabel ?? "").slice(0, 80),
    tools: Array.isArray(payload.tools) ? payload.tools.slice(0, 25) : [],
    outcomes: Array.isArray(payload.outcomes) ? payload.outcomes.slice(0, 25) : [],
    instructorId: String(payload.instructorId ?? "").slice(0, 128),
    isFeatured: Boolean(payload.isFeatured),
    isPublished: payload.isPublished !== false,
    sortOrder: Number(payload.sortOrder ?? 1),
  };
  try {
    await setDoc(doc(db, "belajar_courses", id), {
      ...docData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      item: {
        ...docData,
        instructorName: "Tim Mentor ARIDEV",
        instructorRole: "Praktisi",
        instructorPhoto: "",
        chapterCount: 0,
        lessonCount: 0,
        previewCount: 0,
        studentCount: 0,
        chapters: [],
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `belajar_courses/${id}`);
  }
}

export async function updateAdminBelajarCourse(
  _token: string,
  id: string,
  payload: Record<string, unknown>
): Promise<{ item: BelajarCourseSummary }> {
  const title = String(payload.title ?? "").trim().slice(0, 200);
  const slug = slugify(String(payload.slug ?? title)) || id;
  const docData = {
    id,
    slug,
    title,
    subtitle: String(payload.subtitle ?? "").slice(0, 500),
    description: String(payload.description ?? "").slice(0, 8000),
    category: String(payload.category ?? "Vibe Coding & AI").slice(0, 100),
    level: String(payload.level ?? "Pemula").slice(0, 60),
    thumbnail: String(payload.thumbnail ?? "").slice(0, 600000),
    trailerUrl: String(payload.trailerUrl ?? "").slice(0, 500),
    price: Math.max(0, Number(payload.price ?? 0)),
    totalDurationLabel: String(payload.totalDurationLabel ?? "").slice(0, 80),
    tools: Array.isArray(payload.tools) ? payload.tools.slice(0, 25) : [],
    outcomes: Array.isArray(payload.outcomes) ? payload.outcomes.slice(0, 25) : [],
    instructorId: String(payload.instructorId ?? "").slice(0, 128),
    isFeatured: Boolean(payload.isFeatured),
    isPublished: payload.isPublished !== false,
    sortOrder: Number(payload.sortOrder ?? 1),
  };
  try {
    await updateDoc(doc(db, "belajar_courses", id), {
      ...docData,
      updatedAt: serverTimestamp(),
    });
    return {
      item: {
        ...docData,
        instructorName: "Tim Mentor ARIDEV",
        instructorRole: "Praktisi",
        instructorPhoto: "",
        chapterCount: 0,
        lessonCount: 0,
        previewCount: 0,
        studentCount: 0,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `belajar_courses/${id}`);
  }
}

export async function deleteAdminBelajarCourse(
  _token: string,
  id: string
): Promise<{ ok: boolean }> {
  try {
    const [chaptersSnap, lessonsSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_chapters"), where("courseId", "==", id), limit(100))),
      getDocs(query(collection(db, "belajar_lessons"), where("courseId", "==", id), limit(300))),
    ]);
    const batch = writeBatch(db);
    for (const c of chaptersSnap.docs) batch.delete(c.ref);
    for (const l of lessonsSnap.docs) {
      batch.delete(l.ref);
      batch.delete(doc(db, "belajar_lesson_media", l.id));
    }
    batch.delete(doc(db, "belajar_courses", id));
    await batch.commit();
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `belajar_courses/${id}`);
  }
}

export async function saveAdminBelajarCurriculum(
  _token: string,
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
  try {
    const [existingChSnap, existingLsSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_chapters"), where("courseId", "==", courseId), limit(100))),
      getDocs(query(collection(db, "belajar_lessons"), where("courseId", "==", courseId), limit(300))),
    ]);

    const keepChIds = new Set<string>();
    const keepLsIds = new Set<string>();
    const batch = writeBatch(db);
    const outChapters: BelajarChapter[] = [];

    chapters.forEach((ch, ci) => {
      const chId = ch.id && /^[a-zA-Z0-9_-]+$/.test(ch.id) ? ch.id : generateSafeId("bch");
      keepChIds.add(chId);
      const chExists = existingChSnap.docs.some((d) => d.id === chId);
      const chRef = doc(db, "belajar_chapters", chId);
      if (chExists) {
        batch.update(chRef, {
          title: ch.title.trim().slice(0, 200) || `Bab ${ci + 1}`,
          sortOrder: ci + 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(chRef, {
          id: chId,
          courseId,
          title: ch.title.trim().slice(0, 200) || `Bab ${ci + 1}`,
          sortOrder: ci + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const outLessons: BelajarLesson[] = [];
      ch.lessons.forEach((l, li) => {
        const lId = l.id && /^[a-zA-Z0-9_-]+$/.test(l.id) ? l.id : generateSafeId("bls");
        keepLsIds.add(lId);
        const lExists = existingLsSnap.docs.some((d) => d.id === lId);
        const lRef = doc(db, "belajar_lessons", lId);
        const lData = {
          chapterId: chId,
          courseId,
          title: l.title.trim().slice(0, 200) || `Materi ${li + 1}`,
          summary: (l.summary || "").slice(0, 2000),
          durationLabel: (l.durationLabel || "08:00").slice(0, 40),
          durationSeconds: 0,
          isFreePreview: Boolean(l.isFreePreview),
          sortOrder: li + 1,
        };
        if (lExists) {
          batch.update(lRef, { ...lData, updatedAt: serverTimestamp() });
        } else {
          batch.set(lRef, {
            id: lId,
            ...lData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch.set(doc(db, "belajar_lesson_media", lId), {
          lessonId: lId,
          courseId,
          isFreePreview: Boolean(l.isFreePreview),
          videoUrl: (l.videoUrl || "").slice(0, 1000),
          resources: Array.isArray(l.resources) ? l.resources.slice(0, 20) : [],
          updatedAt: serverTimestamp(),
        });
        outLessons.push({
          id: lId,
          chapterId: chId,
          title: lData.title,
          summary: lData.summary,
          videoUrl: l.videoUrl || "",
          durationLabel: lData.durationLabel,
          durationSeconds: 0,
          isFreePreview: lData.isFreePreview,
          isUnlocked: true,
          resources: Array.isArray(l.resources) ? l.resources.slice(0, 20) : [],
          sortOrder: li + 1,
          isCompleted: false,
          note: "",
        });
      });

      outChapters.push({
        id: chId,
        courseId,
        title: ch.title.trim() || `Bab ${ci + 1}`,
        sortOrder: ci + 1,
        lessons: outLessons,
      });
    });

    for (const oldCh of existingChSnap.docs) {
      if (!keepChIds.has(oldCh.id)) batch.delete(oldCh.ref);
    }
    for (const oldLs of existingLsSnap.docs) {
      if (!keepLsIds.has(oldLs.id)) {
        batch.delete(oldLs.ref);
        batch.delete(doc(db, "belajar_lesson_media", oldLs.id));
      }
    }

    await batch.commit();
    return { chapters: outChapters };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `belajar_curriculum/${courseId}`);
  }
}

export async function fetchAdminBelajarEnrollments(
  _token: string
): Promise<{ items: AdminBelajarEnrollment[] }> {
  try {
    const [enrSnap, studentsSnap, coursesSnap, lessonsSnap, progSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_enrollments"), limit(300))),
      getDocs(query(collection(db, "belajar_students"), limit(300))),
      getDocs(query(collection(db, "belajar_courses"), limit(100))),
      getDocs(query(collection(db, "belajar_lessons"), limit(500))),
      getDocs(query(collection(db, "belajar_progress"), limit(1000))),
    ]);

    const stMap = new Map<string, Record<string, unknown>>();
    for (const s of studentsSnap.docs) stMap.set(s.id, s.data() as Record<string, unknown>);

    const cMap = new Map<string, Record<string, unknown>>();
    for (const c of coursesSnap.docs) cMap.set(c.id, c.data() as Record<string, unknown>);

    const lsCount = new Map<string, number>();
    for (const l of lessonsSnap.docs) {
      const cid = String(l.data().courseId ?? "");
      lsCount.set(cid, (lsCount.get(cid) ?? 0) + 1);
    }

    const doneCount = new Map<string, number>();
    for (const p of progSnap.docs) {
      if (p.data().isCompleted === true) {
        const key = `${String(p.data().studentId ?? "")}__${String(p.data().courseId ?? "")}`;
        doneCount.set(key, (doneCount.get(key) ?? 0) + 1);
      }
    }

    const items: AdminBelajarEnrollment[] = enrSnap.docs
      .map((d) => {
        const e = d.data() as Record<string, unknown>;
        const sid = String(e.studentId ?? "");
        const cid = String(e.courseId ?? "");
        const st = stMap.get(sid) ?? {};
        const c = cMap.get(cid) ?? {};
        const total = lsCount.get(cid) ?? 0;
        const done = doneCount.get(`${sid}__${cid}`) ?? 0;
        return {
          id: d.id,
          studentId: sid,
          studentName: String(st.fullName ?? "Siswa"),
          studentEmail: String(st.email ?? ""),
          studentPhone: String(st.phone ?? ""),
          courseId: cid,
          courseTitle: String(c.title ?? "Kelas Video"),
          courseSlug: String(c.slug ?? ""),
          priceSnapshot: Number(e.priceSnapshot ?? 0),
          accessStatus: String(e.accessStatus ?? "menunggu_konfirmasi") as
            | "aktif"
            | "menunggu_konfirmasi"
            | "dibatalkan",
          completedLessons: done,
          totalLessons: total,
          progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
          certificateCode: String(e.certificateCode ?? ""),
          adminNotes: String(e.adminNotes ?? ""),
          createdAt: toIsoString(e.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admin/belajar_enrollments");
  }
}

export async function patchAdminBelajarEnrollment(
  _token: string,
  id: string,
  payload: { accessStatus: string; adminNotes: string }
): Promise<{ ok: boolean; accessStatus: string }> {
  try {
    await updateDoc(doc(db, "belajar_enrollments", id), {
      accessStatus: payload.accessStatus,
      adminNotes: payload.adminNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, accessStatus: payload.accessStatus };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `belajar_enrollments/${id}`);
  }
}

export async function fetchAdminBelajarDiscussions(
  _token: string
): Promise<{ items: BelajarDiscussionItem[] }> {
  try {
    const [discSnap, coursesSnap, lessonsSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_discussions"), limit(200))),
      getDocs(query(collection(db, "belajar_courses"), limit(100))),
      getDocs(query(collection(db, "belajar_lessons"), limit(500))),
    ]);
    const cMap = new Map<string, string>();
    for (const c of coursesSnap.docs) cMap.set(c.id, String(c.data().title ?? ""));
    const lMap = new Map<string, string>();
    for (const l of lessonsSnap.docs) lMap.set(l.id, String(l.data().title ?? ""));

    const items: BelajarDiscussionItem[] = discSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          courseId: String(data.courseId ?? ""),
          courseTitle: cMap.get(String(data.courseId ?? "")) ?? "",
          lessonId: String(data.lessonId ?? ""),
          lessonTitle: lMap.get(String(data.lessonId ?? "")) ?? "",
          authorType: String(data.authorType ?? "student"),
          authorName: String(data.authorName ?? "Siswa"),
          body: String(data.body ?? ""),
          parentId: (data.parentId as string | null) ?? null,
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admin/belajar_discussions");
  }
}

export async function replyAdminBelajarDiscussion(
  _token: string,
  payload: {
    courseId: string;
    lessonId: string;
    parentId?: string | null;
    authorName: string;
    body: string;
  }
): Promise<{ ok: boolean; id: string }> {
  const id = generateSafeId("disc");
  try {
    await setDoc(doc(db, "belajar_discussions", id), {
      id,
      courseId: payload.courseId,
      lessonId: payload.lessonId,
      authorType: "mentor",
      authorName: (payload.authorName || "Mentor ARIDEV").slice(0, 160),
      studentId: null,
      body: payload.body.trim().slice(0, 3000),
      parentId: payload.parentId || null,
      createdAt: serverTimestamp(),
    });
    return { ok: true, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `belajar_discussions/${id}`);
  }
}

// Admin Manual Payments & Payment Settings
export async function fetchAdminBelajarPayments(
  _token: string
): Promise<{ items: BelajarPaymentItem[] }> {
  try {
    const [paySnap, stSnap, cSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_payments"), limit(300))),
      getDocs(query(collection(db, "belajar_students"), limit(300))),
      getDocs(query(collection(db, "belajar_courses"), limit(100))),
    ]);
    const stMap = new Map<string, Record<string, unknown>>();
    for (const s of stSnap.docs) stMap.set(s.id, s.data() as Record<string, unknown>);
    const cMap = new Map<string, Record<string, unknown>>();
    for (const c of cSnap.docs) cMap.set(c.id, c.data() as Record<string, unknown>);

    const items: BelajarPaymentItem[] = paySnap.docs
      .map((d) => {
        const p = d.data() as Record<string, unknown>;
        const st = stMap.get(String(p.studentId ?? "")) ?? {};
        const c = cMap.get(String(p.courseId ?? "")) ?? {};
        return {
          id: d.id,
          invoiceCode: String(p.invoiceCode ?? ""),
          enrollmentId: String(p.enrollmentId ?? ""),
          studentId: String(p.studentId ?? ""),
          studentName: String(st.fullName ?? "Siswa"),
          studentEmail: String(st.email ?? ""),
          studentPhone: String(st.phone ?? ""),
          courseId: String(p.courseId ?? ""),
          courseTitle: String(c.title ?? "Kelas Video"),
          courseSlug: String(c.slug ?? ""),
          courseThumbnail: String(c.thumbnail ?? ""),
          amount: Number(p.amount ?? 0),
          paymentMethod: String(p.paymentMethod ?? "Transfer Bank"),
          senderName: String(p.senderName ?? ""),
          senderBank: String(p.senderBank ?? ""),
          transferDate: String(p.transferDate ?? ""),
          notes: String(p.notes ?? ""),
          hasProof: Boolean(p.hasProof),
          proofMime: String(p.proofMime ?? ""),
          proofOriginalName: String(p.proofOriginalName ?? ""),
          status: String(p.status ?? "menunggu_pembayaran"),
          rejectionReason: String(p.rejectionReason ?? ""),
          reviewedBy: (p.reviewedBy as string | null) ?? null,
          reviewedAt: (p.reviewedAt as string | null) ?? null,
          createdAt: toIsoString(p.createdAt),
          updatedAt: toIsoString(p.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admin/belajar_payments");
  }
}

export async function reviewAdminBelajarPayment(
  _token: string,
  paymentId: string,
  payload: { action: "approve" | "reject"; rejectionReason?: string }
): Promise<{ ok: boolean; status: string }> {
  const reviewer = auth.currentUser?.email ?? "Admin ARIDEV";
  const nextStatus = payload.action === "approve" ? "disetujui" : "ditolak";
  try {
    const payRef = doc(db, "belajar_payments", paymentId);
    const paySnap = await getDoc(payRef);
    if (!paySnap.exists()) throw new ApiError("Tagihan tidak ditemukan.", 404);
    const enrollmentId = String(paySnap.data()?.enrollmentId ?? "");

    const batch = writeBatch(db);
    batch.update(payRef, {
      status: nextStatus,
      rejectionReason:
        payload.action === "reject" ? (payload.rejectionReason ?? "").slice(0, 1000) : "",
      reviewedBy: reviewer,
      reviewedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
    if (enrollmentId) {
      batch.update(doc(db, "belajar_enrollments", enrollmentId), {
        accessStatus: payload.action === "approve" ? "aktif" : "menunggu_konfirmasi",
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { ok: true, status: nextStatus };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `belajar_payments/${paymentId}`);
  }
}

export async function updateAdminBelajarPaymentInfo(
  _token: string,
  payload: BelajarPaymentInfo
): Promise<{ item: BelajarPaymentInfo }> {
  try {
    await setDoc(doc(db, "site_settings", "belajar_payment_info"), {
      key: "belajar_payment_info",
      data: payload,
      updatedAt: serverTimestamp(),
    });
    return { item: payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "site_settings/belajar_payment_info");
  }
}

// Admin User Management
export async function fetchAdminUsers(_token: string): Promise<{ items: AdminUserSummary[] }> {
  try {
    const [stSnap, enrSnap, paySnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_students"), limit(300))),
      getDocs(query(collection(db, "belajar_enrollments"), limit(500))),
      getDocs(query(collection(db, "belajar_payments"), limit(500))),
    ]);

    const items: AdminUserSummary[] = stSnap.docs
      .map((d) => {
        const s = d.data() as Record<string, unknown>;
        const sid = d.id;
        const myEnr = enrSnap.docs.filter((e) => e.data().studentId === sid);
        const myPay = paySnap.docs.filter((p) => p.data().studentId === sid);
        return {
          id: sid,
          fullName: String(s.fullName ?? "Siswa"),
          email: String(s.email ?? ""),
          phone: String(s.phone ?? ""),
          avatarUrl: String(s.avatarUrl ?? ""),
          authProvider: String(s.authProvider ?? "google"),
          isActive: s.isActive !== false,
          enrolledCount: myEnr.length,
          activeClassCount: myEnr.filter((e) => e.data().accessStatus === "aktif").length,
          certificateCount: myEnr.filter((e) => Boolean(e.data().certificateCode)).length,
          pendingPaymentCount: myPay.filter(
            (p) => p.data().status === "menunggu_verifikasi"
          ).length,
          totalPaidAmount: myPay
            .filter((p) => p.data().status === "disetujui")
            .reduce((sum, p) => sum + Number(p.data().amount ?? 0), 0),
          activeSessions: s.isActive !== false ? 1 : 0,
          createdAt: toIsoString(s.createdAt),
          updatedAt: toIsoString(s.updatedAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "admin/belajar_students");
  }
}

export async function fetchAdminUserDetail(
  _token: string,
  userId: string
): Promise<AdminUserDetailResponse> {
  try {
    const [stSnap, enrSnap, paySnap, cSnap, lsSnap, progSnap] = await Promise.all([
      getDoc(doc(db, "belajar_students", userId)),
      getDocs(query(collection(db, "belajar_enrollments"), where("studentId", "==", userId), limit(100))),
      getDocs(query(collection(db, "belajar_payments"), where("studentId", "==", userId), limit(100))),
      getDocs(query(collection(db, "belajar_courses"), limit(100))),
      getDocs(query(collection(db, "belajar_lessons"), limit(500))),
      getDocs(query(collection(db, "belajar_progress"), where("studentId", "==", userId), limit(500))),
    ]);
    if (!stSnap.exists()) throw new ApiError("Pengguna tidak ditemukan.", 404);
    const s = stSnap.data() as Record<string, unknown>;
    const cMap = new Map<string, Record<string, unknown>>();
    for (const c of cSnap.docs) cMap.set(c.id, c.data() as Record<string, unknown>);
    const lsCount = new Map<string, number>();
    for (const l of lsSnap.docs) {
      const cid = String(l.data().courseId ?? "");
      lsCount.set(cid, (lsCount.get(cid) ?? 0) + 1);
    }
    const doneCount = new Map<string, number>();
    for (const p of progSnap.docs) {
      if (p.data().isCompleted === true) {
        const cid = String(p.data().courseId ?? "");
        doneCount.set(cid, (doneCount.get(cid) ?? 0) + 1);
      }
    }

    return {
      user: {
        id: userId,
        fullName: String(s.fullName ?? "Siswa"),
        email: String(s.email ?? ""),
        phone: String(s.phone ?? ""),
        avatarUrl: String(s.avatarUrl ?? ""),
        authProvider: String(s.authProvider ?? "google"),
        isActive: s.isActive !== false,
        createdAt: toIsoString(s.createdAt),
        updatedAt: toIsoString(s.updatedAt),
      },
      enrollments: enrSnap.docs.map((d) => {
        const e = d.data() as Record<string, unknown>;
        const cid = String(e.courseId ?? "");
        const c = cMap.get(cid) ?? {};
        const total = lsCount.get(cid) ?? 0;
        const done = doneCount.get(cid) ?? 0;
        return {
          id: d.id,
          courseId: cid,
          courseTitle: String(c.title ?? "Kelas Video"),
          courseSlug: String(c.slug ?? ""),
          courseCategory: String(c.category ?? ""),
          priceSnapshot: Number(e.priceSnapshot ?? 0),
          accessStatus: String(e.accessStatus ?? "menunggu_konfirmasi"),
          completedLessons: done,
          totalLessons: total,
          progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
          certificateCode: String(e.certificateCode ?? ""),
          createdAt: toIsoString(e.createdAt),
        };
      }),
      payments: paySnap.docs
        .map((d) => {
          const p = d.data() as Record<string, unknown>;
          const c = cMap.get(String(p.courseId ?? "")) ?? {};
          return {
            id: d.id,
            invoiceCode: String(p.invoiceCode ?? ""),
            enrollmentId: String(p.enrollmentId ?? ""),
            studentId: userId,
            studentName: String(s.fullName ?? "Siswa"),
            studentEmail: String(s.email ?? ""),
            studentPhone: String(s.phone ?? ""),
            courseId: String(p.courseId ?? ""),
            courseTitle: String(c.title ?? "Kelas Video"),
            courseSlug: String(c.slug ?? ""),
            courseThumbnail: String(c.thumbnail ?? ""),
            amount: Number(p.amount ?? 0),
            paymentMethod: String(p.paymentMethod ?? "Transfer Bank"),
            senderName: String(p.senderName ?? ""),
            senderBank: String(p.senderBank ?? ""),
            transferDate: String(p.transferDate ?? ""),
            notes: String(p.notes ?? ""),
            hasProof: Boolean(p.hasProof),
            proofMime: String(p.proofMime ?? ""),
            proofOriginalName: String(p.proofOriginalName ?? ""),
            status: String(p.status ?? "menunggu_pembayaran"),
            rejectionReason: String(p.rejectionReason ?? ""),
            reviewedBy: (p.reviewedBy as string | null) ?? null,
            reviewedAt: (p.reviewedAt as string | null) ?? null,
            createdAt: toIsoString(p.createdAt),
            updatedAt: toIsoString(p.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.GET, `admin/belajar_students/${userId}`);
  }
}

export async function createAdminUser(
  _token: string,
  payload: { fullName: string; email: string; phone: string; password?: string; isActive: boolean }
): Promise<{ item: { id: string } }> {
  const id = generateSafeId("usr");
  const email = payload.email.trim().toLowerCase().slice(0, 200);
  try {
    await setDoc(doc(db, "belajar_students", id), {
      id,
      fullName: payload.fullName.trim().slice(0, 160),
      email,
      phone: payload.phone.trim().slice(0, 40),
      avatarUrl: "",
      authProvider: "google",
      isActive: payload.isActive !== false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { item: { id } };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `belajar_students/${id}`);
  }
}

export async function updateAdminUser(
  _token: string,
  userId: string,
  payload: { fullName?: string; phone?: string; isActive?: boolean; newPassword?: string }
): Promise<{ ok: boolean }> {
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof payload.fullName === "string" && payload.fullName.trim()) {
    patch.fullName = payload.fullName.trim().slice(0, 160);
  }
  if (typeof payload.phone === "string") {
    patch.phone = payload.phone.trim().slice(0, 40);
  }
  if (typeof payload.isActive === "boolean") {
    patch.isActive = payload.isActive;
  }
  try {
    await updateDoc(doc(db, "belajar_students", userId), patch);
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `belajar_students/${userId}`);
  }
}

export async function grantAdminUserCourseAccess(
  _token: string,
  userId: string,
  courseId: string
): Promise<{ ok: boolean; courseTitle: string }> {
  try {
    const courseSnap = await getDoc(doc(db, "belajar_courses", courseId));
    if (!courseSnap.exists()) throw new ApiError("Kelas tidak ditemukan.", 404);
    const courseTitle = String(courseSnap.data()?.title ?? "Kelas Video");
    const price = Number(courseSnap.data()?.price ?? 0);
    const eid = enrollmentDocId(userId, courseId);
    const enrRef = doc(db, "belajar_enrollments", eid);
    const existing = await getDoc(enrRef);

    if (existing.exists()) {
      await updateDoc(enrRef, {
        accessStatus: "aktif",
        adminNotes: "Akses diaktifkan manual oleh admin",
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(enrRef, {
        id: eid,
        studentId: userId,
        courseId,
        priceSnapshot: price,
        accessStatus: "aktif",
        lastLessonId: "",
        certificateCode: "",
        completedAt: null,
        adminNotes: "Akses diberikan manual oleh admin",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true, courseTitle };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `belajar_enrollments/${userId}`);
  }
}

export async function deleteAdminUser(_token: string, userId: string): Promise<{ ok: boolean }> {
  try {
    const [enrSnap, progSnap, paySnap, revSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_enrollments"), where("studentId", "==", userId), limit(100))),
      getDocs(query(collection(db, "belajar_progress"), where("studentId", "==", userId), limit(300))),
      getDocs(query(collection(db, "belajar_payments"), where("studentId", "==", userId), limit(100))),
      getDocs(query(collection(db, "belajar_reviews"), where("studentId", "==", userId), limit(100))),
    ]);
    const batch = writeBatch(db);
    for (const e of enrSnap.docs) batch.delete(e.ref);
    for (const p of progSnap.docs) batch.delete(p.ref);
    for (const r of revSnap.docs) batch.delete(r.ref);
    for (const pay of paySnap.docs) {
      batch.delete(pay.ref);
      batch.delete(doc(db, "belajar_payment_proofs", pay.id));
    }
    batch.delete(doc(db, "belajar_students", userId));
    await batch.commit();
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `belajar_students/${userId}`);
  }
}

// Verified Graduate Course Reviews
function reviewDocId(studentId: string, courseId: string): string {
  return `${studentId}__${courseId}`;
}

function serializeCourseReview(
  id: string,
  d: Record<string, unknown>,
  courseMap?: Map<string, Record<string, unknown>>
): BelajarCourseReview {
  const cid = String(d.courseId ?? "");
  const course = courseMap?.get(cid);
  return {
    id,
    courseId: cid,
    courseTitle: course ? String(course.title ?? "Kelas Video") : undefined,
    courseSlug: course ? String(course.slug ?? "") : undefined,
    studentId: String(d.studentId ?? ""),
    studentName: String(d.studentName ?? "Lulusan Kelas"),
    studentAvatarUrl: String(d.studentAvatarUrl ?? ""),
    rating: Math.min(5, Math.max(1, Math.round(Number(d.rating ?? 5)))),
    comment: String(d.comment ?? ""),
    isPublished: d.isPublished === true,
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt),
  };
}

export async function fetchPublishedBelajarReviews(
  maxCount = 6
): Promise<{ items: BelajarCourseReview[] }> {
  try {
    const [revSnap, coursesSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, "belajar_reviews"),
          where("isPublished", "==", true),
          limit(100)
        )
      ),
      getDocs(
        query(
          collection(db, "belajar_courses"),
          where("isPublished", "==", true),
          limit(100)
        )
      ),
    ]);
    const courseMap = new Map<string, Record<string, unknown>>();
    for (const c of coursesSnap.docs) {
      courseMap.set(c.id, c.data() as Record<string, unknown>);
    }
    const items = revSnap.docs
      .map((d) => serializeCourseReview(d.id, d.data() as Record<string, unknown>, courseMap))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, maxCount);
    return { items };
  } catch {
    return { items: [] };
  }
}

export async function fetchBelajarCourseReviews(
  courseId: string
): Promise<{
  items: BelajarCourseReview[];
  averageRating: number;
  totalCount: number;
  myReview: BelajarCourseReview | null;
}> {
  try {
    const uid = auth.currentUser?.uid ?? null;
    const [pubSnap, mySnap] = await Promise.all([
      getDocs(
        query(
          collection(db, "belajar_reviews"),
          where("courseId", "==", courseId),
          where("isPublished", "==", true),
          limit(200)
        )
      ),
      uid ? getDoc(doc(db, "belajar_reviews", reviewDocId(uid, courseId))).catch(() => null) : Promise.resolve(null),
    ]);

    const items = pubSnap.docs
      .map((d) => serializeCourseReview(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const totalCount = items.length;
    const averageRating =
      totalCount > 0
        ? Math.round((items.reduce((acc, r) => acc + r.rating, 0) / totalCount) * 10) / 10
        : 0;

    const myReview =
      mySnap && mySnap.exists()
        ? serializeCourseReview(mySnap.id, mySnap.data() as Record<string, unknown>)
        : uid
        ? items.find((r) => r.studentId === uid) ?? null
        : null;

    return { items, averageRating, totalCount, myReview };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `belajar_reviews/${courseId}`);
  }
}

export async function submitCourseReview(
  _token: string,
  courseId: string,
  payload: { rating: number; comment: string }
): Promise<{ item: BelajarCourseReview; message: string }> {
  const uid = requireSignedInUid();
  const rating = Math.min(5, Math.max(1, Math.round(Number(payload.rating))));
  const comment = payload.comment.trim().slice(0, 2000);
  if (comment.length < 10) {
    throw new ApiError("Tuliskan ulasan minimal 10 karakter agar bermanfaat bagi peserta lain.", 400);
  }

  const rid = reviewDocId(uid, courseId);
  const revRef = doc(db, "belajar_reviews", rid);

  try {
    const [existingRev, enrSnap, studentSnap] = await Promise.all([
      getDoc(revRef),
      getDoc(doc(db, "belajar_enrollments", enrollmentDocId(uid, courseId))),
      getDoc(doc(db, "belajar_students", uid)),
    ]);

    const studentName = (
      (studentSnap.exists() ? String(studentSnap.data()?.fullName ?? "") : "") ||
      auth.currentUser?.displayName ||
      "Peserta ARIDEV"
    )
      .trim()
      .slice(0, 160);
    const studentAvatarUrl = (
      (studentSnap.exists() ? String(studentSnap.data()?.avatarUrl ?? "") : "") ||
      auth.currentUser?.photoURL ||
      ""
    )
      .trim()
      .slice(0, 600);

    if (existingRev.exists()) {
      await updateDoc(revRef, {
        rating,
        comment,
        studentName: studentName.length >= 2 ? studentName : "Peserta ARIDEV",
        studentAvatarUrl,
        updatedAt: serverTimestamp(),
      });
      const prev = existingRev.data() as Record<string, unknown>;
      const isPub = prev.isPublished === true;
      return {
        item: {
          id: rid,
          courseId,
          studentId: uid,
          studentName,
          studentAvatarUrl,
          rating,
          comment,
          isPublished: isPub,
          createdAt: toIsoString(prev.createdAt),
          updatedAt: new Date().toISOString(),
        },
        message: isPub
          ? "Ulasan Anda berhasil diperbarui."
          : "Ulasan Anda diperbarui dan menunggu publikasi admin.",
      };
    }

    if (!enrSnap.exists() || enrSnap.data()?.accessStatus !== "aktif") {
      throw new ApiError("Anda belum terdaftar aktif di kelas ini.", 403);
    }
    const enrData = enrSnap.data();
    if (!enrData?.completedAt && !enrData?.certificateCode) {
      throw new ApiError(
        "Selesaikan 100% materi video terlebih dahulu untuk memberikan ulasan kelas.",
        403
      );
    }

    await setDoc(revRef, {
      id: rid,
      courseId,
      studentId: uid,
      studentName: studentName.length >= 2 ? studentName : "Peserta ARIDEV",
      studentAvatarUrl,
      rating,
      comment,
      isPublished: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = new Date().toISOString();
    return {
      item: {
        id: rid,
        courseId,
        studentId: uid,
        studentName,
        studentAvatarUrl,
        rating,
        comment,
        isPublished: false,
        createdAt: now,
        updatedAt: now,
      },
      message: "Terima kasih! Ulasan Anda berhasil dikirim dan menunggu kurasi admin untuk dipublikasikan.",
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `belajar_reviews/${rid}`);
  }
}

export async function deleteMyCourseReview(
  _token: string,
  courseId: string
): Promise<{ ok: boolean }> {
  const uid = requireSignedInUid();
  const rid = reviewDocId(uid, courseId);
  try {
    await deleteDoc(doc(db, "belajar_reviews", rid));
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `belajar_reviews/${rid}`);
  }
}

export async function fetchAdminBelajarReviews(
  _token: string
): Promise<{ items: BelajarCourseReview[] }> {
  try {
    const [revSnap, coursesSnap] = await Promise.all([
      getDocs(query(collection(db, "belajar_reviews"), limit(300))),
      getDocs(query(collection(db, "belajar_courses"), limit(100))),
    ]);
    const courseMap = new Map<string, Record<string, unknown>>();
    for (const c of coursesSnap.docs) {
      courseMap.set(c.id, c.data() as Record<string, unknown>);
    }
    const items = revSnap.docs
      .map((d) => serializeCourseReview(d.id, d.data() as Record<string, unknown>, courseMap))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "belajar_reviews");
  }
}

export async function toggleAdminBelajarReviewVisibility(
  _token: string,
  reviewId: string,
  isPublished: boolean
): Promise<{ ok: boolean }> {
  try {
    await updateDoc(doc(db, "belajar_reviews", reviewId), {
      isPublished,
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `belajar_reviews/${reviewId}`);
  }
}

export async function deleteAdminBelajarReview(
  _token: string,
  reviewId: string
): Promise<{ ok: boolean }> {
  try {
    await deleteDoc(doc(db, "belajar_reviews", reviewId));
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `belajar_reviews/${reviewId}`);
  }
}
