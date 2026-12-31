import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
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

const SITE_DATA_CHANNEL = "aridev_site_data_sync";
const SITE_DATA_STORAGE_KEY = "aridev_site_data_sync_ts";

export function broadcastSiteDataUpdated(): void {
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(SITE_DATA_CHANNEL);
      ch.postMessage({ type: "refresh", ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
  try {
    window.localStorage.setItem(SITE_DATA_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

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
  courses: [],
  documentation: [],
  events: [],
  mentors: [],
  faqs: [],
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  refreshSiteData: async () => {},
});

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [documentation, setDocumentation] = useState<DocumentationRecord[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [mentors, setMentors] = useState<Instructor[]>([]);
  const [faqs, setFaqs] = useState<FaqRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);
  const lastFetchedAtRef = useRef<number>(0);

  const refreshSiteData = useCallback(async () => {
    lastFetchedAtRef.current = Date.now();
    try {
      const data = await fetchPublicBootstrap();
      if (Array.isArray(data.courses)) setCourses(data.courses);
      if (Array.isArray(data.documentation)) setDocumentation(data.documentation);
      if (Array.isArray(data.events)) setEvents(data.events);
      if (Array.isArray(data.mentors)) setMentors(data.mentors);
      if (Array.isArray(data.faqs)) setFaqs(data.faqs);
      if (data.settings && typeof data.settings === "object") {
        const incoming = { ...data.settings };
        if (
          incoming.brandName &&
          /^(PT\s+)?ARIDEV\s+STUDIO(\s+CREATIVE)?$/i.test(incoming.brandName.trim())
        ) {
          incoming.brandName = SITE_CONFIG.brandName;
        }
        if (
          incoming.legalName &&
          /^(PT\s+)?ARIDEV\s+STUDIO(\s+CREATIVE)?$/i.test(incoming.legalName.trim())
        ) {
          incoming.legalName = SITE_CONFIG.legalName;
        }
        if (
          incoming.tagline &&
          incoming.tagline.trim() === "Belajar Hari Ini, Bangun Masa Depan Digital."
        ) {
          incoming.tagline = SITE_CONFIG.tagline;
        }
        if (
          incoming.websiteUrl &&
          /^https?:\/\/(course\.)?aridevstudio\.com\/?$/i.test(incoming.websiteUrl.trim())
        ) {
          incoming.websiteUrl = SITE_CONFIG.websiteUrl;
        }
        setSettings((prev) => ({
          ...prev,
          ...incoming,
        }));
      }
    } catch {
      // Keep current state safely if bootstrap call fails
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(SITE_DATA_CHANNEL);
        channel.onmessage = () => {
          void refreshSiteData();
        };
      }
    } catch {
      // Ignore unsupported BroadcastChannel
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === SITE_DATA_STORAGE_KEY) {
        void refreshSiteData();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastFetchedAtRef.current > 15_000) {
        void refreshSiteData();
      }
    };

    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      channel?.close();
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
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
