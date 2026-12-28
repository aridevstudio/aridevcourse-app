export interface SiteConfiguration {
  brandName: string;
  legalName: string;
  foundedYear: number;
  websiteUrl: string;
  tagline: string;
  regionFocus: string;
  whatsappNumber: string | null;
  whatsappDisplay: string;
  contactEmail: string | null;
  officialAddress: string;
  operatingHours: string;
  registrationFormUrl: string | null;
  socialLinks: {
    instagram: string | null;
    linkedin: string | null;
    youtube: string | null;
    github: string | null;
  };
}

export const SITE_CONFIG: SiteConfiguration = {
  brandName: "ARIDEV STUDIO CREATIVE",
  legalName: "PT ARIDEV STUDIO CREATIVE",
  foundedYear: 2021,
  websiteUrl: "https://course.aridevstudio.com",
  tagline: "Belajar Hari Ini, Bangun Masa Depan Digital.",
  regionFocus: "Sukabumi, Jawa Barat & Online Seluruh Indonesia",
  whatsappNumber: "6282321632097",
  whatsappDisplay: "+62 823-2163-2097",
  contactEmail: "aridevstudio@gmail.com",
  officialAddress: "Sukabumi, Jawa Barat, Indonesia",
  operatingHours: "Senin – Sabtu, 09:00 – 17:00 WIB (Jadwal dapat disesuaikan)",
  registrationFormUrl: null,
  socialLinks: {
    instagram: "https://www.instagram.com/aridevstudio/",
    linkedin: "https://www.linkedin.com/company/ari-developer",
    youtube: null,
    github: null,
  },
};

export interface NavChildItem {
  label: string;
  to: string;
  description?: string;
}

export interface NavLinkItem {
  label: string;
  to: string;
  external?: boolean;
  children?: NavChildItem[];
}

export const PRIMARY_NAV_LINKS: NavLinkItem[] = [
  { label: "Beranda", to: "/" },
  { label: "Tentang", to: "/tentang-kami" },
  {
    label: "Kursus",
    to: "/kursus",
    children: [
      {
        label: "Semua Kursus",
        to: "/kursus",
        description: "Seluruh kelas Hard Skills & Soft Skills",
      },
      {
        label: "Kursus Online",
        to: "/kursus?format=online",
        description: "Belajar interaktif dari mana saja",
      },
      {
        label: "Kursus Offline",
        to: "/kursus?format=offline",
        description: "Tatap muka di Sukabumi & sekitarnya",
      },
    ],
  },
  {
    label: "Belajar",
    to: "/belajar",
    children: [
      {
        label: "Katalog Kelas Video",
        to: "/belajar",
        description: "Kelas video mandiri, preview gratis & sertifikat",
      },
      {
        label: "Dashboard Siswa",
        to: "/belajar/dashboard",
        description: "Akses kelas saya, upload bukti & riwayat bayar",
      },
    ],
  },
  { label: "Program", to: "/program" },
  { label: "Private Class", to: "/private-class" },
  { label: "Pelatihan", to: "/pelatihan" },
  { label: "Portofolio", to: "/galeri" },
  { label: "Event", to: "/event" },
  {
    label: "Artikel",
    to: "https://www.aridevstudio.com/articles",
    external: true,
  },
];

export const LEARNING_METHODS = [
  {
    id: "regular",
    index: "01",
    title: "Kelas Reguler",
    summary:
      "Kelas terstruktur dalam kelompok kecil dengan jadwal rutin dan pendampingan bertahap dari dasar hingga praktik proyek.",
    audience: "Pelajar, mahasiswa, dan pemula yang ingin belajar terarah.",
  },
  {
    id: "private",
    index: "02",
    title: "Private Class",
    summary:
      "Pembelajaran intensif satu lawan satu atau kelompok mikro dengan kurikulum yang disesuaikan penuh terhadap target dan ritme peserta.",
    audience: "Profesional, mahasiswa tingkat akhir, atau peralihan karier.",
  },
  {
    id: "bootcamp",
    index: "03",
    title: "Bootcamp Intensif",
    summary:
      "Program percepatan kompetensi dengan fokus pengerjaan proyek nyata, tinjauan kode, dan kesiapan kerja di bidang teknologi.",
    audience: "Peserta yang menargetkan penguasaan keterampilan dalam waktu terfokus.",
  },
  {
    id: "online",
    index: "04",
    title: "Pembelajaran Online",
    summary:
      "Sesi interaktif langsung dari mana saja di seluruh Indonesia dengan materi rekaman, latihan terpandu, dan diskusi daring.",
    audience: "Peserta di luar Sukabumi atau yang membutuhkan fleksibilitas lokasi.",
  },
  {
    id: "offline",
    index: "05",
    title: "Pelatihan Offline",
    summary:
      "Pertemuan tatap muka langsung di wilayah Sukabumi dan sekitarnya untuk interaksi praktik lebih dekat bersama mentor.",
    audience: "Peserta lokal Sukabumi yang menyukai bimbingan tatap muka.",
  },
  {
    id: "corporate",
    index: "06",
    title: "Pelatihan Korporasi & Instansi",
    summary:
      "Workshop dan program peningkatan kapasitas digital yang dirancang khusus sesuai kebutuhan tim perusahaan, sekolah, atau instansi.",
    audience: "Perusahaan, UMKM, sekolah, universitas, dan lembaga pemerintah.",
  },
];

export const LEARNING_JOURNEY_STEPS = [
  {
    step: "01",
    title: "Pilih Program",
    description:
      "Telusuri jalur Hard Skills atau Soft Skills sesuai minat, tingkat pemahaman awal, dan tujuan karier atau organisasi Anda.",
  },
  {
    step: "02",
    title: "Daftar Pelatihan",
    description:
      "Konsultasikan kebutuhan jadwal serta format belajar (online, offline Sukabumi, atau hybrid) sebelum mengonfirmasi keikutsertaan.",
  },
  {
    step: "03",
    title: "Ikuti Pembelajaran",
    description:
      "Pelajari materi inti melalui sesi terstruktur, studi kasus relevan, latihan terarah, dan diskusi aktif bersama pembimbing.",
  },
  {
    step: "04",
    title: "Kembangkan Kompetensi",
    description:
      "Bangun portofolio proyek nyata serta asah keterampilan teknis dan komunikasi agar siap menghadapi tuntutan dunia kerja digital.",
  },
];

export const WHY_CHOOSE_US_ITEMS = [
  {
    number: "01",
    title: "Pembelajaran Praktis Berbasis Proyek",
    description:
      "Materi tidak berhenti pada teori. Peserta mengerjakan studi kasus dan latihan terapan yang mencerminkan tantangan kerja sehari-hari.",
  },
  {
    number: "02",
    title: "Kurikulum Relevan Kebutuhan Industri",
    description:
      "Topik disusun mengikuti praktik pengembangan perangkat lunak, desain antarmuka, pemasaran digital, serta komunikasi profesional terkini.",
  },
  {
    number: "03",
    title: "Mentoring dan Bimbingan Terarah",
    description:
      "Peserta mendapatkan umpan balik langsung saat menghadapi kendala teknis maupun penyusunan proyek agar proses belajar tetap terukur.",
  },
  {
    number: "04",
    title: "Metode Belajar Fleksibel",
    description:
      "Tersedia opsi kelas reguler, private class, maupun pelatihan instansi dengan format online nasional atau tatap muka di Sukabumi.",
  },
  {
    number: "05",
    title: "Pengembangan Teknis & Profesional",
    description:
      "Menggabungkan penguasaan hard skills digital dengan soft skills seperti komunikasi, kepemimpinan, dan pemecahan masalah.",
  },
];

export const PARTNERSHIP_TARGETS = [
  {
    title: "Sekolah & SMK",
    description:
      "Pelatihan pengayaan kurikulum teknologi, pemrograman dasar, dan kesiapan karier digital bagi siswa maupun tenaga pendidik.",
  },
  {
    title: "Universitas & Perguruan Tinggi",
    description:
      "Workshop tematik, seminar teknologi, serta pelatihan praktis pendamping mata kuliah untuk mahasiswa.",
  },
  {
    title: "Instansi Pemerintah",
    description:
      "Program peningkatan literasi digital, pengelolaan data, dan keterampilan komunikasi profesional aparatur.",
  },
  {
    title: "Perusahaan & Korporasi",
    description:
      "Pelatihan in-house terkurasi untuk meningkatkan produktivitas tim teknis, pemasaran digital, dan manajemen proyek.",
  },
  {
    title: "UMKM & Pelaku Usaha",
    description:
      "Pendampingan praktis pemasaran digital, pembuatan identitas visual, serta pemanfaatan web untuk pertumbuhan usaha.",
  },
  {
    title: "Komunitas Profesional",
    description:
      "Kolaborasi penyelenggaraan webinar, diskusi teknologi, dan bootcamp bersama komunitas pengembang maupun kreator lokal.",
  },
];
