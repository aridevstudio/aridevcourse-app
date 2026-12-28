import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { PUBLISHED_COURSES } from "../data/courses";
import { PUBLISHED_EVENTS } from "../data/events";
import { GALLERY_ITEMS } from "../data/gallery";
import { VERIFIED_INSTRUCTORS } from "../data/instructors";
import {
  fetchPublicBootstrap,
  type DocumentationRecord,
  type FaqRecord,
  type SiteSettingsRecord,
} from "../lib/api";
import { SITE_CONFIG } from "../lib/constants";
import type { Instructor } from "../types/article";
import type { Course } from "../types/course";
import type { EventItem } from "../types/event";

const DEFAULT_SETTINGS: SiteSettingsRecord = {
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

const DEFAULT_DOCS: DocumentationRecord[] = GALLERY_ITEMS.map((item, idx) => ({
  ...item,
  isFeatured: idx < 4,
  sortOrder: idx + 1,
}));

const DEFAULT_FAQS: FaqRecord[] = [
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

interface SiteDataContextValue {
  courses: Course[];
  documentation: DocumentationRecord[];
  events: EventItem[];
  mentors: Instructor[];
  faqs: FaqRecord[];
  settings: SiteSettingsRecord;
  isLoaded: boolean;
  refreshSiteData: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue>({
  courses: PUBLISHED_COURSES,
  documentation: DEFAULT_DOCS,
  events: PUBLISHED_EVENTS,
  mentors: VERIFIED_INSTRUCTORS,
  faqs: DEFAULT_FAQS,
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  refreshSiteData: async () => {},
});

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<Course[]>(PUBLISHED_COURSES);
  const [documentation, setDocumentation] =
    useState<DocumentationRecord[]>(DEFAULT_DOCS);
  const [events, setEvents] = useState<EventItem[]>(PUBLISHED_EVENTS);
  const [mentors, setMentors] = useState<Instructor[]>(VERIFIED_INSTRUCTORS);
  const [faqs, setFaqs] = useState<FaqRecord[]>(DEFAULT_FAQS);
  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  const refreshSiteData = useCallback(async () => {
    try {
      const data = await fetchPublicBootstrap();
      if (Array.isArray(data.courses)) setCourses(data.courses);
      if (Array.isArray(data.documentation)) setDocumentation(data.documentation);
      if (Array.isArray(data.events)) setEvents(data.events);
      if (Array.isArray(data.mentors)) setMentors(data.mentors);
      if (Array.isArray(data.faqs)) setFaqs(data.faqs);
      if (data.settings && typeof data.settings === "object") {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
        }));
      }
    } catch {
      // Keep static fallback snapshot silently so public site stays usable
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  const value = useMemo<SiteDataContextValue>(
    () => ({
      courses,
      documentation,
      events,
      mentors,
      faqs,
      settings,
      isLoaded,
      refreshSiteData,
    }),
    [courses, documentation, events, mentors, faqs, settings, isLoaded, refreshSiteData]
  );

  return (
    <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>
  );
}

export function useSiteData() {
  return useContext(SiteDataContext);
}
