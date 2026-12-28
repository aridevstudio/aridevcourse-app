import type { Instructor } from "../types/article";

export const INSTRUCTORS: Instructor[] = [
  {
    id: "inst-aji-ramdani",
    name: "Aji Ramdani Ari",
    role: "Full-Stack Developer, UI/UX & Digital Mentor",
    industryBackground: "Software & Desain Digital",
    experienceLabel: "500+ Peserta Didik",
    photo: "/assets/aistudio/WhatsApp_Image_2025-08-30_at_08.40.31_0e1a869c.jpeg",
    photoPosition: "object-[50%_26%]",
    bio: "Founder & CEO PT Aridev Studio Creative sekaligus praktisi IT & Media di PT Suka Teknologi Global. Aktif membimbing pelatihan pemrograman web, desain antarmuka, dan pemasaran digital.",
    experienceHighlights: [
      "Founder & CEO — PT Aridev Studio Creative",
      "Staff IT & Media — PT Suka Teknologi Global",
      "Instruktur — LPK Sukarobot Academy & Vokraf",
    ],
    credentialsTitle: "Sertifikasi Inti",
    certifications: [
      "BNSP Programming & Software Development",
      "BNSP Instruktur Terampil & Digital Marketing",
      "Narasumber Junior Web Developer – Kemenaker RI",
    ],
    specialties: [
      "Full-Stack Web",
      "UI/UX & Desain Grafis",
      "Digital Marketing",
    ],
    portfolioUrl: "https://aridevstudio.github.io/ajiramdani/",
    isVerified: true,
  },
  {
    id: "inst-annisa-ramlan",
    name: "Annisa Siti Farikha Ramlan",
    role: "Public Speaking, Microsoft Office & IoT Mentor",
    industryBackground: "Teknik Elektro, IoT & Komunikasi",
    experienceLabel: "Asisten Peneliti BRIN",
    photo: "/assets/aistudio/WhatsApp_Image_2026-12-13_at_19.56.05_70d86ddf.jpeg",
    photoPosition: "object-[50%_14%]",
    bio: "Mahasiswi Teknik Elektro Universitas Nusa Putra dengan pengalaman riset di BRIN serta pengajar Public Speaking dan teknologi. Berfokus pada komunikasi publik, Microsoft Office, dan dasar IoT.",
    experienceHighlights: [
      "Asisten Peneliti Magang (Smart Grid) — BRIN",
      "Tentor Public Speaking — LKP Do'a Bangsa",
      "Trainer Teknologi & Robotika — Sukarobot Academy",
    ],
    credentialsTitle: "Pencapaian Inti",
    certifications: [
      "Pemakalah Terbaik Seminar Nasional STEADI 2026",
      "Pengembang Prototipe Smart Flood Gate (IoT)",
      "Juara 1 Duta Baca Kab. Sukabumi & Inovasi Kreatif Nasional",
    ],
    specialties: [
      "Public Speaking",
      "Microsoft Office",
      "Internet of Things (IoT)",
    ],
    isVerified: true,
  },
];

export const VERIFIED_INSTRUCTORS = INSTRUCTORS.filter(
  (inst) => inst.isVerified
);

export function getVerifiedInstructor(id?: string): Instructor | undefined {
  if (!id) return undefined;
  return VERIFIED_INSTRUCTORS.find((inst) => inst.id === id);
}
