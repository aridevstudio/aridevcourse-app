import type { CourseLevel } from "../types/course";
import type { EventStatus } from "../types/event";

const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/**
 * Format YYYY-MM-DD to Indonesian standard: DD Month YYYY
 */
export function formatTanggalIndonesia(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = INDONESIAN_MONTHS[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatRupiah(amount?: number): string {
  if (typeof amount !== "number" || Number.isNaN(amount)) {
    return "Hubungi Kami";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCourseLevel(level: CourseLevel, customLabel?: string): string {
  if (customLabel) return customLabel;
  switch (level) {
    case "Beginner":
      return "Pemula";
    case "Intermediate":
      return "Menengah";
    case "Advanced":
      return "Lanjutan";
  }
}

export function getEventStatusLabel(status: EventStatus): {
  label: string;
  toneClass: string;
} {
  switch (status) {
    case "open":
      return {
        label: "Pendaftaran Dibuka",
        toneClass: "text-emerald-700",
      };
    case "upcoming":
      return {
        label: "Akan Datang",
        toneClass: "text-brand-700",
      };
    case "closed":
      return {
        label: "Pendaftaran Ditutup",
        toneClass: "text-amber-700",
      };
    case "completed":
      return {
        label: "Selesai",
        toneClass: "text-slate-500",
      };
  }
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
