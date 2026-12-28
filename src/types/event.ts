export type EventStatus = "upcoming" | "open" | "closed" | "completed";

export type EventFormat = "Online" | "Offline" | "Hybrid";

export interface EventAgendaItem {
  time: string;
  topic: string;
  description: string;
}

export interface EventPhotoItem {
  src: string;
  webSrc?: string;
  alt: string;
  caption: string;
  orientation?: "landscape" | "portrait";
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  longDescription: string;
  poster: string;
  posterWebSrc?: string;
  posterFit?: "cover" | "contain";
  posterPosition?: string;
  eventDate: string; // YYYY-MM-DD or descriptive archive label
  startTime?: string; // 24-hour HH:mm
  endTime?: string; // 24-hour HH:mm
  location: string;
  format: EventFormat;
  registrationDeadline?: string;
  registrationUrl?: string; // Only populated when verified and configured
  meetingUrl?: string; // Only populated when verified and configured
  requirements: string[];
  agenda: EventAgendaItem[];
  status: EventStatus;
  speaker?: string; // Only populated when verified
  collaborators?: string;
  galleryPhotos?: EventPhotoItem[];
  isPublished: boolean;
  isSampleEvent: boolean;
  seo: {
    title: string;
    description: string;
  };
}
