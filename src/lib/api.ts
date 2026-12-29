import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { COURSES } from "../data/courses";
import { EVENTS } from "../data/events";
import { GALLERY_ITEMS, type GalleryItem } from "../data/gallery";
import { INSTRUCTORS } from "../data/instructors";
import {
  DEFAULT_BELAJAR_PAYMENT_INFO,
  SEED_BELAJAR_COURSES,
} from "../data/belajarSeed";
import type { Instructor } from "../types/article";
import type { Course } from "../types/course";
import type { EventItem } from "../types/event";
import { SITE_CONFIG } from "./constants";
import {
  OperationType,
  auth,
  compressImageDataUrl,
  db,
  generateSafeId,
  handleFirestoreError,
  resizeImageToExactDataUrl,
  slugify,
  toIsoString,
} from "./firebaseDb";
import {
  sanitizeHttpUrl,
  sanitizeMediaUrl,
  stripUnsafeDeep,
} from "./urlSafety";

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
  courses?: Course[];
  documentation?: DocumentationRecord[];
  events?: EventItem[];
  mentors?: Instructor[];
  faqs?: FaqRecord[];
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

const DEFAULT_FAQS_SEED: Omit<FaqRecord, "createdAt" | "updatedAt">[] = [
  {
    id: "faq-pemula",
    question:
      "Apakah kursus di ARIDEV STUDIO CREATIVE cocok untuk pemula tanpa latar belakang IT?",
    answer:
      "Ya. Sebagian besar program seperti Full-Stack Web Development, Python Programming, UI/UX Design, dan Digital Marketing disusun bertahap dari konsep dasar hingga praktik proyek nyata, sehingga ramah bagi pelajar, mahasiswa non-IT, maupun profesional yang ingin beralih karier.",
    sortOrder: 1,
    isPublished: true,
  },
  {
    id: "faq-format-belajar",
    question:
      "Apa saja format belajar yang tersedia (online, offline, atau hybrid)?",
    answer:
      "Kami menyediakan kelas Online interaktif yang dapat diikuti dari seluruh Indonesia, kelas Offline tatap muka di wilayah Sukabumi dan sekitarnya, serta format Hybrid untuk program atau kegiatan tertentu sesuai kesepakatan jadwal.",
    sortOrder: 2,
    isPublished: true,
  },
  {
    id: "faq-lokasi",
    question:
      "Di mana lokasi layanan tatap muka dan apakah melayani peserta di luar Sukabumi?",
    answer:
      "PT ARIDEV STUDIO CREATIVE berbasis di Sukabumi, Jawa Barat untuk kegiatan tatap muka, workshop, dan pelatihan instansi lokal. Peserta maupun mitra dari luar kota tetap dapat mengikuti seluruh kelas reguler, private class, dan webinar secara daring.",
    sortOrder: 3,
    isPublished: true,
  },
  {
    id: "faq-private-class",
    question: "Apakah tersedia Private Class 1-on-1 dengan jadwal fleksibel?",
    answer:
      "Tersedia. Melalui program Private Class, Anda dapat belajar secara 1-on-1 atau kelompok kecil dengan materi dan kecepatan belajar yang disesuaikan target pribadi, proyek kampus, atau kebutuhan pekerjaan bersama mentor praktisi.",
    sortOrder: 4,
    isPublished: true,
  },
  {
    id: "faq-instansi",
    question:
      "Bagaimana cara kerja sama pelatihan untuk perusahaan, sekolah, kampus, atau instansi?",
    answer:
      "Tim perusahaan, UMKM, sekolah/SMK, universitas, LPK, maupun komunitas dapat mengajukan pelatihan in-house (Corporate Training), workshop, atau seminar kolaborasi. Silabus, durasi, dan studi kasus akan disesuaikan dengan kebutuhan peserta Anda.",
    sortOrder: 5,
    isPublished: true,
  },
  {
    id: "faq-pendaftaran-biaya",
    question:
      "Bagaimana cara mendaftar atau mengetahui biaya terbaru setiap program?",
    answer:
      "Silakan konsultasikan program pilihan Anda melalui halaman Kontak atau langsung menghubungi WhatsApp resmi kami di +62 823-2163-2097. Tim kami akan menginformasikan jadwal terdekat, rincian silabus, dan biaya resmi sesuai format belajar yang dipilih.",
    sortOrder: 6,
    isPublished: true,
  },
];

function serializeDocWithDates<T>(
  id: string,
  raw: Record<string, unknown>
): T {
  return {
    ...raw,
    id,
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  } as unknown as T;
}

function stripUndefinedDeep<T>(value: T): T {
  return stripUnsafeDeep(value);
}

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  return stripUnsafeDeep(obj);
}

export function formatReadableError(err: unknown, fallback = "Terjadi kesalahan."): string {
  if (!err) return fallback;
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string; path?: string };
    if (parsed && typeof parsed.error === "string") {
      if (parsed.error.toLowerCase().includes("insufficient permissions")) {
        return `Akses ditolak pada koleksi "${parsed.path || "-"}". Pastikan Anda masuk dengan akun admin Google yang terverifikasi.`;
      }
      return parsed.error;
    }
  } catch {
    // Plain error message
  }
  return raw || fallback;
}

function normalizeResourcePayload(
  resource: string,
  id: string,
  payload: unknown
): Record<string, unknown> {
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<
    string,
    unknown
  >;

  switch (resource) {
    case "courses": {
      const title = String(p.title ?? "").trim().slice(0, 200);
      const slug = slugify(String(p.slug ?? title)) || id;
      const category = String(p.category ?? "Teknologi").trim().slice(0, 100);
      return stripUndefined({
        id,
        slug,
        title,
        category,
        categorySlug: slugify(String(p.categorySlug ?? category)).slice(0, 100),
        pathType: p.pathType === "soft-skills" ? "soft-skills" : "hard-skills",
        description: String(p.description ?? "").trim().slice(0, 1500),
        longDescription: String(p.longDescription ?? "").trim().slice(0, 15000),
        thumbnail: sanitizeMediaUrl(p.thumbnail, 600000),
        visualAccent: String(p.visualAccent ?? "blue").slice(0, 40),
        level: String(p.level ?? "Beginner").slice(0, 60),
        levelLabelId: String(p.levelLabelId ?? "Pemula").slice(0, 60),
        duration: String(p.duration ?? "").slice(0, 100),
        totalMeetings:
          p.totalMeetings === null ||
          p.totalMeetings === undefined ||
          p.totalMeetings === ""
            ? null
            : (() => {
                const n = Math.round(Number(p.totalMeetings));
                return Number.isFinite(n) && n > 0 ? Math.min(500, n) : null;
              })(),
        format: Array.isArray(p.format) ? p.format.slice(0, 10) : ["Online"],
        price:
          p.price === null || p.price === undefined || p.price === ""
            ? null
            : Number(p.price) || 0,
        learningOutcomes: Array.isArray(p.learningOutcomes)
          ? p.learningOutcomes.slice(0, 30)
          : [],
        skillsGained: Array.isArray(p.skillsGained)
          ? p.skillsGained.slice(0, 30)
          : [],
        curriculum: Array.isArray(p.curriculum) ? p.curriculum.slice(0, 40) : [],
        targetParticipants: Array.isArray(p.targetParticipants)
          ? p.targetParticipants.slice(0, 25)
          : [],
        prerequisites: Array.isArray(p.prerequisites)
          ? p.prerequisites.slice(0, 25)
          : [],
        faqs: Array.isArray(p.faqs) ? p.faqs.slice(0, 25) : [],
        instructorId: String(p.instructorId ?? "").slice(0, 128),
        isFeatured: Boolean(p.isFeatured),
        isPublished: p.isPublished !== false,
        isSampleCurriculum: Boolean(p.isSampleCurriculum),
        seo:
          p.seo && typeof p.seo === "object"
            ? stripUnsafeDeep(p.seo)
            : { title, description: String(p.description ?? "").slice(0, 160) },
      });
    }
    case "documentation":
      return stripUndefined({
        id,
        title: String(p.title ?? "").trim().slice(0, 200),
        category: String(p.category ?? "Kegiatan").trim().slice(0, 100),
        location: String(p.location ?? "").trim().slice(0, 200),
        dateLabel: String(p.dateLabel ?? "").trim().slice(0, 100),
        caption: String(p.caption ?? "").trim().slice(0, 1500),
        image: sanitizeMediaUrl(p.image, 600000),
        webSrc: sanitizeMediaUrl(p.webSrc ?? p.image, 600000),
        orientation: p.orientation === "portrait" ? "portrait" : "landscape",
        objectPosition: String(p.objectPosition ?? "center").slice(0, 60),
        alt: String(p.alt ?? p.title ?? "Dokumentasi ARIDEV").slice(0, 300),
        eventSlug: String(p.eventSlug ?? "").slice(0, 140),
        isFeatured: Boolean(p.isFeatured),
        sortOrder: Number.isFinite(Number(p.sortOrder)) ? Number(p.sortOrder) : 0,
      });
    case "events": {
      const title = String(p.title ?? "").trim().slice(0, 200);
      const slug = slugify(String(p.slug ?? title)) || id;
      const cleanGalleryPhotos = Array.isArray(p.galleryPhotos)
        ? p.galleryPhotos.slice(0, 30).map((gp) => {
            const g = (gp && typeof gp === "object" ? gp : {}) as Record<string, unknown>;
            return {
              src: sanitizeMediaUrl(g.src, 600000),
              webSrc: sanitizeMediaUrl(g.webSrc ?? g.src, 600000),
              alt: String(g.alt ?? title).slice(0, 300),
              caption: String(g.caption ?? "").slice(0, 500),
              orientation: g.orientation === "portrait" ? "portrait" : "landscape",
            };
          }).filter((g) => Boolean(g.src))
        : [];
      return stripUndefined({
        id,
        slug,
        title,
        category: String(p.category ?? "Workshop").trim().slice(0, 100),
        description: String(p.description ?? "").trim().slice(0, 1500),
        longDescription: String(p.longDescription ?? "").trim().slice(0, 15000),
        poster: sanitizeMediaUrl(p.poster, 600000),
        posterWebSrc: sanitizeMediaUrl(p.posterWebSrc ?? p.poster, 600000),
        posterFit: String(p.posterFit ?? "cover").slice(0, 30),
        posterPosition: String(p.posterPosition ?? "center").slice(0, 60),
        eventDate: String(p.eventDate ?? "").trim().slice(0, 60),
        startTime: String(p.startTime ?? "").slice(0, 40),
        endTime: String(p.endTime ?? "").slice(0, 40),
        location: String(p.location ?? "").trim().slice(0, 200),
        format: String(p.format ?? "Online").slice(0, 60),
        registrationDeadline: String(p.registrationDeadline ?? "").slice(0, 60),
        registrationUrl: sanitizeHttpUrl(p.registrationUrl, 500),
        meetingUrl: sanitizeHttpUrl(p.meetingUrl, 500),
        ticketPrice:
          p.ticketPrice === null || p.ticketPrice === undefined || p.ticketPrice === ""
            ? 0
            : Math.max(0, Number(p.ticketPrice) || 0),
        ticketQuota:
          p.ticketQuota === null || p.ticketQuota === undefined || p.ticketQuota === ""
            ? null
            : Math.max(0, Math.round(Number(p.ticketQuota) || 0)),
        meetingPlatform: String(p.meetingPlatform ?? "").slice(0, 40),
        offlineCheckInNote: String(p.offlineCheckInNote ?? "").slice(0, 500),
        requirements: Array.isArray(p.requirements) ? p.requirements.slice(0, 30) : [],
        agenda: Array.isArray(p.agenda) ? p.agenda.slice(0, 40) : [],
        status: String(p.status ?? "upcoming").slice(0, 40),
        speaker: String(p.speaker ?? "").slice(0, 200),
        collaborators: String(p.collaborators ?? "").slice(0, 300),
        galleryPhotos: cleanGalleryPhotos,
        isPublished: p.isPublished !== false,
        isSampleEvent: Boolean(p.isSampleEvent),
        seo:
          p.seo && typeof p.seo === "object"
            ? stripUnsafeDeep(p.seo)
            : { title, description: String(p.description ?? "").slice(0, 160) },
      });
    }
    case "mentors":
      return stripUndefined({
        id,
        name: String(p.name ?? "").trim().slice(0, 160),
        role: String(p.role ?? "").trim().slice(0, 160),
        industryBackground: String(p.industryBackground ?? "").slice(0, 300),
        experienceLabel: String(p.experienceLabel ?? "").slice(0, 100),
        photo: sanitizeMediaUrl(p.photo, 600000),
        photoPosition: String(p.photoPosition ?? "top").slice(0, 60),
        bio: String(p.bio ?? "").slice(0, 5000),
        experienceHighlights: Array.isArray(p.experienceHighlights)
          ? p.experienceHighlights.slice(0, 25)
          : [],
        credentialsTitle: String(p.credentialsTitle ?? "").slice(0, 200),
        certifications: Array.isArray(p.certifications)
          ? p.certifications.slice(0, 25)
          : [],
        specialties: Array.isArray(p.specialties) ? p.specialties.slice(0, 25) : [],
        portfolioUrl: sanitizeHttpUrl(p.portfolioUrl, 500),
        isVerified: p.isVerified !== false,
        sortOrder: Number.isFinite(Number(p.sortOrder)) ? Number(p.sortOrder) : 0,
      });
    case "faqs":
      return {
        id,
        question: String(p.question ?? "").trim().slice(0, 500),
        answer: String(p.answer ?? "").trim().slice(0, 4000),
        sortOrder: Number.isFinite(Number(p.sortOrder)) ? Number(p.sortOrder) : 0,
        isPublished: p.isPublished !== false,
      };
    default:
      throw new ApiError(`Resource "${resource}" tidak dikenali.`, 400);
  }
}

// Public API
export async function fetchPublicBootstrap(): Promise<BootstrapResponse> {
  const results = await Promise.allSettled([
    getDocs(query(collection(db, "courses"), where("isPublished", "==", true), limit(100))),
    getDocs(query(collection(db, "documentation"), orderBy("sortOrder", "asc"), limit(150))),
    getDocs(query(collection(db, "events"), where("isPublished", "==", true), limit(100))),
    getDocs(query(collection(db, "mentors"), orderBy("sortOrder", "asc"), limit(50))),
    getDocs(query(collection(db, "faqs"), where("isPublished", "==", true), limit(50))),
    getDoc(doc(db, "site_settings", "company_profile")),
  ]);

  const [coursesRes, docsRes, eventsRes, mentorsRes, faqsRes, settingsRes] = results;

  const response: BootstrapResponse = {
    settings: {},
  };

  if (coursesRes.status === "fulfilled") {
    response.courses = coursesRes.value.docs
      .map((d) => serializeDocWithDates<Course>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  } else {
    console.error("Gagal memuat kursus publik dari Firestore:", coursesRes.reason);
  }

  if (docsRes.status === "fulfilled") {
    response.documentation = docsRes.value.docs.map((d) =>
      serializeDocWithDates<DocumentationRecord>(d.id, d.data() as Record<string, unknown>)
    );
  } else {
    console.error("Gagal memuat dokumentasi publik dari Firestore:", docsRes.reason);
  }

  if (eventsRes.status === "fulfilled") {
    response.events = eventsRes.value.docs
      .map((d) => serializeDocWithDates<EventItem>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => String(b.eventDate ?? "").localeCompare(String(a.eventDate ?? "")));
  } else {
    console.error("Gagal memuat event publik dari Firestore:", eventsRes.reason);
  }

  if (mentorsRes.status === "fulfilled") {
    response.mentors = mentorsRes.value.docs.map((d) =>
      serializeDocWithDates<Instructor>(d.id, d.data() as Record<string, unknown>)
    );
  } else {
    console.error("Gagal memuat mentor publik dari Firestore:", mentorsRes.reason);
  }

  if (faqsRes.status === "fulfilled") {
    response.faqs = faqsRes.value.docs
      .map((d) => serializeDocWithDates<FaqRecord>(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } else {
    console.error("Gagal memuat FAQ publik dari Firestore:", faqsRes.reason);
  }

  if (settingsRes.status === "fulfilled") {
    const rawSettings = settingsRes.value.exists()
      ? ((settingsRes.value.data()?.data as Partial<SiteSettingsRecord>) ?? {})
      : {};
    response.settings = {
      ...rawSettings,
      ...(rawSettings.websiteUrl !== undefined
        ? { websiteUrl: normalizeSiteWebsiteUrl(rawSettings.websiteUrl) }
        : {}),
    };
  }

  return response;
}

export async function hasSiteProfileInFirestore(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, "site_settings", "company_profile"));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function submitPublicInquiry(payload: {
  fullName: string;
  email: string;
  phone: string;
  interest: string;
  format: string;
  message: string;
}): Promise<{ id: string; message: string }> {
  const fullName = payload.fullName.trim().slice(0, 160);
  const email = payload.email.trim().toLowerCase().slice(0, 200);
  const phone = payload.phone.trim().slice(0, 40);
  const interest = payload.interest.trim().slice(0, 200) || "Konsultasi Umum";
  const format = payload.format.trim().slice(0, 80) || "Online";
  const message = payload.message.trim().slice(0, 4000);

  if (fullName.length < 2) throw new ApiError("Nama lengkap minimal 2 karakter.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError("Format email tidak valid.", 400);
  }
  if (message.length < 5) throw new ApiError("Pesan minimal 5 karakter.", 400);

  const id = generateSafeId("inq");
  try {
    await setDoc(doc(db, "inquiries", id), {
      id,
      fullName,
      email,
      phone,
      interest,
      format,
      message,
      status: "baru",
      adminNotes: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      message: "Pesan Anda berhasil dikirim. Tim kami akan segera menghubungi Anda.",
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

// Legacy auth stubs kept for clean compilation while AdminAuthGate uses Google SSO
export async function fetchAdminAuthStatus(): Promise<{
  needsSetup: boolean;
  envPasswordEnabled: boolean;
}> {
  return { needsSetup: false, envPasswordEnabled: false };
}

export async function setupAdminAccount(_payload: {
  username: string;
  email: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; admin: { id: string; label: string; email?: string } }> {
  throw new ApiError("Gunakan login Google admin yang telah diotorisasi.", 400);
}

export async function loginAdmin(_payload: {
  identifier: string;
  password: string;
}): Promise<{ token: string; expiresAt: number; admin: { id: string; label: string; email?: string } }> {
  throw new ApiError("Gunakan tombol Masuk dengan Google untuk akun admin.", 400);
}

export async function logoutAdmin(_token: string): Promise<{ ok: boolean }> {
  return { ok: true };
}

// Admin Overview & Uploads
export async function fetchAdminOverview(_token: string): Promise<AdminOverviewResponse> {
  async function safeCount(
    label: string,
    qRef: ReturnType<typeof query> | ReturnType<typeof collection>
  ): Promise<number> {
    try {
      const res = await getCountFromServer(qRef);
      return res.data().count;
    } catch {
      try {
        const snap = await getDocs(query(qRef as ReturnType<typeof collection>, limit(500)));
        return snap.size;
      } catch (err) {
        console.error(`Overview count failed for ${label}:`, err);
        return 0;
      }
    }
  }

  const [
    courses,
    publishedCourses,
    documentation,
    events,
    mentors,
    faqs,
    inquiries,
    newInquiries,
    users,
    pendingPayments,
  ] = await Promise.all([
    safeCount("courses", collection(db, "courses")),
    safeCount("courses:published", query(collection(db, "courses"), where("isPublished", "==", true))),
    safeCount("documentation", collection(db, "documentation")),
    safeCount("events", collection(db, "events")),
    safeCount("mentors", collection(db, "mentors")),
    safeCount("faqs", collection(db, "faqs")),
    safeCount("inquiries", collection(db, "inquiries")),
    safeCount("inquiries:baru", query(collection(db, "inquiries"), where("status", "==", "baru"))),
    safeCount("belajar_students", collection(db, "belajar_students")),
    safeCount(
      "belajar_payments:pending",
      query(collection(db, "belajar_payments"), where("status", "==", "menunggu_verifikasi"))
    ),
  ]);

  let recentInquiries: InquiryRecord[] = [];
  try {
    const recentInqSnap = await getDocs(
      query(collection(db, "inquiries"), orderBy("createdAt", "desc"), limit(6))
    );
    recentInquiries = recentInqSnap.docs.map((d) =>
      serializeDocWithDates<InquiryRecord>(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "inquiries");
  }

  return {
    stats: {
      courses,
      publishedCourses,
      documentation,
      events,
      mentors,
      faqs,
      inquiries,
      newInquiries,
      users,
      pendingPayments,
    },
    recentInquiries,
    database: {
      engine: "Firebase Firestore",
      filename: "cloud-firestore",
      sizeBytes: 0,
    },
  };
}

export async function uploadAdminImage(
  _token: string,
  dataUrl: string,
  options?: { width?: number; height?: number; fit?: "cover" | "contain" }
): Promise<{ url: string; mime: string; sizeBytes: number; width?: number; height?: number }> {
  if (!/^data:image\/(jpeg|png|webp);base64,/i.test(dataUrl)) {
    throw new ApiError("Hanya format JPEG, PNG, atau WebP yang diizinkan.", 400);
  }
  if (options?.width && options?.height) {
    const resized = await resizeImageToExactDataUrl(
      dataUrl,
      options.width,
      options.height,
      420_000,
      options.fit ?? "cover"
    );
    return {
      url: resized.dataUrl,
      mime: resized.mime,
      sizeBytes: resized.dataUrl.length,
      width: resized.width,
      height: resized.height,
    };
  }
  const compressed = await compressImageDataUrl(dataUrl, 1280, 420_000);
  return {
    url: compressed.dataUrl,
    mime: compressed.mime,
    sizeBytes: compressed.dataUrl.length,
  };
}

// Generic Admin Resource Helpers
export async function adminList<T>(resource: string, _token: string): Promise<{ items: T[] }> {
  try {
    const snap = await getDocs(query(collection(db, resource), limit(200)));
    const items = snap.docs.map((d) =>
      serializeDocWithDates<T>(d.id, d.data() as Record<string, unknown>)
    );
    if (resource === "documentation" || resource === "mentors" || resource === "faqs") {
      (items as unknown as { sortOrder?: number }[]).sort(
        (a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)
      );
    } else if (resource === "inquiries") {
      (items as unknown as { createdAt?: string }[]).sort((a, b) =>
        String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))
      );
    }
    return { items };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, resource);
  }
}

export async function adminCreate<T>(
  resource: string,
  payload: unknown,
  _token: string
): Promise<{ item: T }> {
  const prefix = resource.slice(0, 3);
  const id = generateSafeId(prefix);
  const data = normalizeResourcePayload(resource, id, payload);
  try {
    await setDoc(doc(db, resource, id), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { item: { ...data, id } as T };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${resource}/${id}`);
  }
}

export async function adminUpdate<T>(
  resource: string,
  id: string,
  payload: unknown,
  _token: string
): Promise<{ item: T }> {
  const data = normalizeResourcePayload(resource, id, payload);
  try {
    const ref = doc(db, resource, id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    }
    return { item: { ...data, id } as T };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${resource}/${id}`);
  }
}

export async function adminPatch<T>(
  resource: string,
  id: string,
  payload: unknown,
  _token: string
): Promise<{ item: T }> {
  const p = stripUnsafeDeep(
    (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>
  );
  const allowedPatchFields = new Set([
    "status",
    "adminNotes",
    "isPublished",
    "isFeatured",
    "sortOrder",
  ]);
  const sanitizedPatch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (allowedPatchFields.has(k)) {
      sanitizedPatch[k] = v;
    }
  }
  try {
    const ref = doc(db, resource, id);
    const patchData: Record<string, unknown> = {
      ...sanitizedPatch,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(ref, patchData);
    const updated = await getDoc(ref);
    return {
      item: serializeDocWithDates<T>(id, (updated.data() ?? {}) as Record<string, unknown>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${resource}/${id}`);
  }
}

export async function adminDelete(
  resource: string,
  id: string,
  _token: string
): Promise<{ ok: boolean }> {
  try {
    await deleteDoc(doc(db, resource, id));
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${resource}/${id}`);
  }
}

export function normalizeSiteWebsiteUrl(rawUrl?: string | null): string {
  const cleaned = String(rawUrl ?? "").trim().replace(/\/+$/, "");
  if (
    !cleaned ||
    cleaned === "https://www.aridevstudio.com" ||
    cleaned === "http://www.aridevstudio.com" ||
    cleaned === "https://aridevstudio.com" ||
    cleaned === "http://aridevstudio.com"
  ) {
    return SITE_CONFIG.websiteUrl;
  }
  const safe = sanitizeHttpUrl(cleaned, 500);
  return safe || SITE_CONFIG.websiteUrl;
}

export async function fetchAdminSettings(
  _token: string
): Promise<{ settings: SiteSettingsRecord }> {
  try {
    const snap = await getDoc(doc(db, "site_settings", "company_profile"));
    const base: SiteSettingsRecord = {
      brandName: SITE_CONFIG.brandName,
      legalName: SITE_CONFIG.legalName,
      foundedYear: SITE_CONFIG.foundedYear,
      websiteUrl: SITE_CONFIG.websiteUrl,
      tagline: SITE_CONFIG.tagline,
      regionFocus: SITE_CONFIG.regionFocus,
      whatsappNumber: SITE_CONFIG.whatsappNumber ?? "",
      whatsappDisplay: SITE_CONFIG.whatsappDisplay,
      contactEmail: SITE_CONFIG.contactEmail ?? "",
      officialAddress: SITE_CONFIG.officialAddress,
      operatingHours: SITE_CONFIG.operatingHours,
      instagram: SITE_CONFIG.socialLinks.instagram ?? "",
      linkedin: SITE_CONFIG.socialLinks.linkedin ?? "",
      youtube: SITE_CONFIG.socialLinks.youtube ?? "",
      github: SITE_CONFIG.socialLinks.github ?? "",
    };
    if (!snap.exists()) return { settings: base };
    const stored = (snap.data()?.data ?? {}) as Partial<SiteSettingsRecord>;
    return {
      settings: {
        ...base,
        ...stored,
        websiteUrl: normalizeSiteWebsiteUrl(stored.websiteUrl),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, "site_settings/company_profile");
  }
}

export async function updateAdminSettings(
  _token: string,
  settings: SiteSettingsRecord
): Promise<{ settings: SiteSettingsRecord }> {
  const sanitizedSettings: SiteSettingsRecord = {
    brandName: String(settings.brandName ?? "").trim().slice(0, 120),
    legalName: String(settings.legalName ?? "").trim().slice(0, 160),
    foundedYear: Number.isFinite(Number(settings.foundedYear)) ? Number(settings.foundedYear) : SITE_CONFIG.foundedYear,
    websiteUrl: normalizeSiteWebsiteUrl(settings.websiteUrl),
    tagline: String(settings.tagline ?? "").trim().slice(0, 300),
    regionFocus: String(settings.regionFocus ?? "").trim().slice(0, 200),
    whatsappNumber: String(settings.whatsappNumber ?? "").replace(/\D/g, "").slice(0, 20),
    whatsappDisplay: String(settings.whatsappDisplay ?? "").trim().slice(0, 40),
    contactEmail: String(settings.contactEmail ?? "").trim().slice(0, 200),
    officialAddress: String(settings.officialAddress ?? "").trim().slice(0, 400),
    operatingHours: String(settings.operatingHours ?? "").trim().slice(0, 200),
    instagram: sanitizeHttpUrl(settings.instagram, 300),
    linkedin: sanitizeHttpUrl(settings.linkedin, 300),
    youtube: sanitizeHttpUrl(settings.youtube, 300),
    github: sanitizeHttpUrl(settings.github, 300),
  };
  try {
    await setDoc(doc(db, "site_settings", "company_profile"), {
      key: "company_profile",
      data: sanitizedSettings,
      updatedAt: serverTimestamp(),
    });
    return { settings: sanitizedSettings };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "site_settings/company_profile");
  }
}

export async function seedAllInitialDataToFirestore(): Promise<{
  seededCollections: number;
  counts: {
    courses: number;
    documentation: number;
    events: number;
    mentors: number;
    faqs: number;
    belajarCourses: number;
    belajarChapters: number;
    belajarLessons: number;
  };
}> {
  if (!auth.currentUser) {
    throw new ApiError("Silakan login sebagai admin terlebih dahulu.", 401);
  }

  async function existingIds(colName: string): Promise<Set<string>> {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(500)));
      return new Set(snap.docs.map((d) => d.id));
    } catch {
      return new Set();
    }
  }

  const [
    exCourses,
    exMentors,
    exDocs,
    exEvents,
    exFaqs,
    exBCourses,
    exBChapters,
    exBLessons,
  ] = await Promise.all([
    existingIds("courses"),
    existingIds("mentors"),
    existingIds("documentation"),
    existingIds("events"),
    existingIds("faqs"),
    existingIds("belajar_courses"),
    existingIds("belajar_chapters"),
    existingIds("belajar_lessons"),
  ]);

  const batch = writeBatch(db);
  const writeVersioned = (
    colName: string,
    id: string,
    existingSet: Set<string>,
    payload: Record<string, unknown>
  ) => {
    const clean = stripUndefinedDeep(payload);
    const ref = doc(db, colName, id);
    if (existingSet.has(id)) {
      batch.update(ref, { ...clean, updatedAt: serverTimestamp() });
    } else {
      batch.set(ref, { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
  };

  // Courses (9)
  for (const c of COURSES) {
    const id = String(c.id).replace(/[^a-zA-Z0-9_-]/g, "-");
    writeVersioned("courses", id, exCourses, {
      ...c,
      id,
      instructorId: c.instructorId ?? "",
      price: typeof c.price === "number" ? c.price : null,
      thumbnail: c.thumbnail ?? "",
      visualAccent: c.visualAccent ?? "blue",
    });
  }

  // Mentors (2)
  INSTRUCTORS.forEach((m, idx) => {
    const id = String(m.id).replace(/[^a-zA-Z0-9_-]/g, "-");
    writeVersioned("mentors", id, exMentors, {
      ...m,
      id,
      portfolioUrl: m.portfolioUrl ?? "",
      photoPosition: m.photoPosition ?? "top",
      credentialsTitle: m.credentialsTitle ?? "",
      isVerified: Boolean(m.isVerified),
      sortOrder: idx + 1,
    });
  });

  // Documentation (9)
  GALLERY_ITEMS.forEach((g, idx) => {
    const id = String(g.id).replace(/[^a-zA-Z0-9_-]/g, "-");
    writeVersioned("documentation", id, exDocs, {
      ...g,
      id,
      webSrc: g.webSrc ?? g.image,
      objectPosition: g.objectPosition ?? "center",
      eventSlug: "",
      isFeatured: idx < 4,
      sortOrder: idx + 1,
    });
  });

  // Events (9)
  for (const e of EVENTS) {
    const id = String(e.id).replace(/[^a-zA-Z0-9_-]/g, "-");
    writeVersioned("events", id, exEvents, {
      ...e,
      id,
      poster: e.poster ?? "",
      posterWebSrc: e.posterWebSrc ?? e.poster ?? "",
      posterFit: e.posterFit ?? "cover",
      posterPosition: e.posterPosition ?? "center",
      registrationDeadline: e.registrationDeadline ?? "",
      registrationUrl: e.registrationUrl ?? "",
      meetingUrl: e.meetingUrl ?? "",
      ticketPrice: typeof e.ticketPrice === "number" ? e.ticketPrice : 0,
      ticketQuota: typeof e.ticketQuota === "number" ? e.ticketQuota : null,
      meetingPlatform: e.meetingPlatform ?? "",
      offlineCheckInNote: e.offlineCheckInNote ?? "",
      speaker: e.speaker ?? "",
      collaborators: e.collaborators ?? "",
      galleryPhotos: e.galleryPhotos ?? [],
    });
  }

  // FAQs (6)
  for (const f of DEFAULT_FAQS_SEED) {
    writeVersioned("faqs", f.id, exFaqs, { ...f });
  }

  // Site Settings (company_profile & belajar_payment_info)
  batch.set(doc(db, "site_settings", "company_profile"), {
    key: "company_profile",
    data: {
      brandName: SITE_CONFIG.brandName,
      legalName: SITE_CONFIG.legalName,
      foundedYear: SITE_CONFIG.foundedYear,
      websiteUrl: SITE_CONFIG.websiteUrl,
      tagline: SITE_CONFIG.tagline,
      regionFocus: SITE_CONFIG.regionFocus,
      whatsappNumber: SITE_CONFIG.whatsappNumber ?? "",
      whatsappDisplay: SITE_CONFIG.whatsappDisplay,
      contactEmail: SITE_CONFIG.contactEmail ?? "",
      officialAddress: SITE_CONFIG.officialAddress,
      operatingHours: SITE_CONFIG.operatingHours,
      instagram: SITE_CONFIG.socialLinks.instagram ?? "",
      linkedin: SITE_CONFIG.socialLinks.linkedin ?? "",
      youtube: SITE_CONFIG.socialLinks.youtube ?? "",
      github: SITE_CONFIG.socialLinks.github ?? "",
    },
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, "site_settings", "belajar_payment_info"), {
    key: "belajar_payment_info",
    data: DEFAULT_BELAJAR_PAYMENT_INFO,
    updatedAt: serverTimestamp(),
  });

  // Video LMS courses (4), chapters (9), lessons (24), lesson_media (24)
  const defaultMentorId = INSTRUCTORS[0]?.id ?? "";
  let belajarChapters = 0;
  let belajarLessons = 0;
  for (const c of SEED_BELAJAR_COURSES) {
    writeVersioned("belajar_courses", c.id, exBCourses, {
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
      instructorId: c.instructorId || defaultMentorId,
      isFeatured: c.isFeatured,
      isPublished: c.isPublished,
      sortOrder: c.sortOrder,
    });

    c.chapters.forEach((ch, ci) => {
      belajarChapters += 1;
      writeVersioned("belajar_chapters", ch.id, exBChapters, {
        id: ch.id,
        courseId: c.id,
        title: ch.title,
        sortOrder: ci + 1,
      });

      ch.lessons.forEach((l, li) => {
        belajarLessons += 1;
        writeVersioned("belajar_lessons", l.id, exBLessons, {
          id: l.id,
          chapterId: ch.id,
          courseId: c.id,
          title: l.title,
          summary: l.summary,
          durationLabel: l.durationLabel,
          durationSeconds: l.durationSeconds,
          isFreePreview: l.isFreePreview,
          sortOrder: li + 1,
        });

        batch.set(doc(db, "belajar_lesson_media", l.id), {
          lessonId: l.id,
          courseId: c.id,
          isFreePreview: l.isFreePreview,
          videoUrl: l.videoUrl,
          resources: l.resources,
          updatedAt: serverTimestamp(),
        });
      });
    });
  }

  try {
    await batch.commit();
    return {
      seededCollections: 7,
      counts: {
        courses: COURSES.length,
        documentation: GALLERY_ITEMS.length,
        events: EVENTS.length,
        mentors: INSTRUCTORS.length,
        faqs: DEFAULT_FAQS_SEED.length,
        belajarCourses: SEED_BELAJAR_COURSES.length,
        belajarChapters,
        belajarLessons,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "admin/seed");
  }
}

export async function downloadAdminBackup(_token: string): Promise<void> {
  const { exportFirestoreBackup } = await import("./backupApi");
  await exportFirestoreBackup({ includeProofs: true });
}
