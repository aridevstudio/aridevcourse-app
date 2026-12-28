export interface SeedBelajarResource {
  title: string;
  url: string;
}

export interface SeedBelajarLesson {
  id: string;
  title: string;
  summary: string;
  videoUrl: string;
  durationLabel: string;
  durationSeconds: number;
  isFreePreview: boolean;
  resources: SeedBelajarResource[];
}

export interface SeedBelajarChapter {
  id: string;
  title: string;
  lessons: SeedBelajarLesson[];
}

export interface SeedBelajarCourse {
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
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  chapters: SeedBelajarChapter[];
}

export const DEFAULT_BELAJAR_PAYMENT_INFO = {
  instructions:
    "Lakukan transfer sesuai nominal tagihan ke rekening resmi PT ARIDEV STUDIO CREATIVE, lalu upload bukti transfer (JPG, PNG, WebP, atau PDF) melalui Dashboard Siswa. Admin akan memverifikasi dan mengaktifkan akses kelas Anda.",
  accounts: [] as { bankName: string; accountNumber: string; accountHolder: string }[],
  qrisImageUrl: "",
  whatsappConfirmNote:
    "Setelah upload bukti pembayaran, status akan otomatis berubah menjadi Menunggu Verifikasi dan dapat Anda pantau langsung di tab Riwayat Pembayaran.",
};

export const SEED_BELAJAR_COURSES: SeedBelajarCourse[] = [
  {
    id: "bcrs-vibe-coding",
    slug: "vibe-coding",
    title: "Vibe Coding: Bangun Aplikasi Web Modern dengan AI",
    subtitle:
      "Kelas video mandiri gratis untuk mempelajari alur kerja prompt engineering, arsitektur produk, hingga deploy website siap pakai bersama AI.",
    description:
      "Di kelas ini Anda belajar cara mengubah ide menjadi aplikasi web fungsional secara terstruktur dengan bantuan AI. Mulai dari menyusun product brief, merancang struktur data dan antarmuka responsif, melakukan debugging cepat, hingga merilis proyek ke domain produksi.",
    category: "Vibe Coding & AI",
    level: "Pemula",
    thumbnail: "/assets/belajar/vibe-coding.jpg",
    trailerUrl: "",
    price: 0,
    totalDurationLabel: "2 Jam 45 Menit",
    tools: ["VS Code", "React + Tailwind", "AI Coding Assistant", "GitHub", "Firebase"],
    outcomes: [
      "Menyusun brief produk dan spesifikasi fitur yang jelas untuk AI",
      "Membangun halaman landing dan dashboard responsif dengan cepat",
      "Menghubungkan antarmuka ke API dan basis data secara aman",
      "Memahami cara audit error, refactoring, dan merilis aplikasi",
    ],
    instructorId: "",
    isFeatured: true,
    isPublished: true,
    sortOrder: 1,
    chapters: [
      {
        id: "bch-vc-1",
        title: "Bab 1: Fondasi & Mindset Vibe Coding",
        lessons: [
          {
            id: "bls-vc-1",
            title: "Pengenalan Vibe Coding & Alur Kerja Modern",
            summary:
              "Memahami peran manusia sebagai arsitek produk dan AI sebagai akselerator implementasi kode agar hasil tetap rapi dan terkendali.",
            videoUrl: "",
            durationLabel: "11:20",
            durationSeconds: 680,
            isFreePreview: true,
            resources: [
              { title: "Artikel Panduan ARIDEV", url: "https://course.aridevstudio.com/artikel" },
            ],
          },
          {
            id: "bls-vc-2",
            title: "Menulis Brief Fitur & Struktur Halaman yang Jelas",
            summary:
              "Teknik memecah ide besar menjadi target halaman, komponen utama, dan skema data sederhana sebelum mulai menulis prompt.",
            videoUrl: "",
            durationLabel: "14:05",
            durationSeconds: 845,
            isFreePreview: true,
            resources: [],
          },
          {
            id: "bls-vc-3",
            title: "Menyiapkan Workspace Proyek Lokal",
            summary:
              "Instalasi editor, struktur folder React + TypeScript + Tailwind CSS, serta konfigurasi kontrol versi menggunakan Git.",
            videoUrl: "",
            durationLabel: "16:30",
            durationSeconds: 990,
            isFreePreview: true,
            resources: [],
          },
        ],
      },
      {
        id: "bch-vc-2",
        title: "Bab 2: Merancang Antarmuka & Fitur Inti",
        lessons: [
          {
            id: "bls-vc-4",
            title: "Membangun Layout Responsif & Sistem Warna",
            summary:
              "Cara menjaga konsistensi tipografi, hierarki visual, dan spasi agar tampilan bersih di layar desktop maupun ponsel.",
            videoUrl: "",
            durationLabel: "21:15",
            durationSeconds: 1275,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-vc-5",
            title: "Membuat Komponen Interaktif, Filter & Form",
            summary:
              "Mengelola state React dengan rapi, menambahkan pencarian real-time, serta validasi formulir yang ramah pengguna.",
            videoUrl: "",
            durationLabel: "24:40",
            durationSeconds: 1480,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-vc-6",
            title: "Integrasi Backend API & Basis Data Cloud",
            summary:
              "Menyimpan data pengguna secara persisten ke database dan memastikan alur input tetap aman dari kesalahan.",
            videoUrl: "",
            durationLabel: "28:10",
            durationSeconds: 1690,
            isFreePreview: false,
            resources: [],
          },
        ],
      },
      {
        id: "bch-vc-3",
        title: "Bab 3: Evaluasi, Keamanan & Deployment",
        lessons: [
          {
            id: "bls-vc-7",
            title: "Debugging Cepat & Review Kualitas Kode",
            summary:
              "Strategi membaca pesan error TypeScript/build, memperbaiki bug tanpa merusak fitur lain, dan merapikan komponen.",
            videoUrl: "",
            durationLabel: "18:50",
            durationSeconds: 1130,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-vc-8",
            title: "Dasar Keamanan Aplikasi Web",
            summary:
              "Pemeriksaan penting sebelum rilis: sanitasi input, perlindungan sesi, dan mencegah kebocoran data sensitif.",
            videoUrl: "",
            durationLabel: "15:40",
            durationSeconds: 940,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-vc-9",
            title: "Build Produksi & Publikasi ke Domain",
            summary:
              "Menyiapkan perintah build, memeriksa optimasi SEO dasar, lalu mempublikasikan proyek agar siap masuk portofolio.",
            videoUrl: "",
            durationLabel: "14:30",
            durationSeconds: 870,
            isFreePreview: false,
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "bcrs-fullstack-web",
    slug: "fullstack-react-express-sqlite",
    title: "Full-Stack Web Modern: React, Firebase & TypeScript",
    subtitle:
      "Bangun aplikasi web dinamis lengkap dengan autentikasi, database cloud Firestore, dashboard admin, dan deployment ke Vercel.",
    description:
      "Kelas proyek komprehensif untuk menguasai arsitektur full-stack dari frontend React hingga autentikasi Google SSO, Firestore Security Rules, dan publikasi produksi. Cocok bagi mahasiswa maupun developer pemula yang ingin memiliki portofolio web dinamis nyata.",
    category: "Full-Stack Web",
    level: "Menengah",
    thumbnail: "/assets/belajar/fullstack-web.jpg",
    trailerUrl: "",
    price: 249000,
    totalDurationLabel: "4 Jam 10 Menit",
    tools: ["React 19", "TypeScript", "Firebase Firestore", "Tailwind CSS", "Vercel"],
    outcomes: [
      "Merancang struktur koleksi dokumen Firestore yang efisien",
      "Menerapkan autentikasi Google SSO dan aturan akses berbasis peran",
      "Membangun dashboard admin CRUD dengan validasi ketat",
      "Merilis aplikasi web produksi ke domain kustom di Vercel",
    ],
    instructorId: "",
    isFeatured: false,
    isPublished: true,
    sortOrder: 2,
    chapters: [
      {
        id: "bch-fs-1",
        title: "Bab 1: Arsitektur & Setup Backend Cloud",
        lessons: [
          {
            id: "bls-fs-1",
            title: "Gambaran Proyek & Arsitektur Folder",
            summary: "Memetakan alur data dari browser React menuju Firestore dan Auth.",
            videoUrl: "",
            durationLabel: "12:15",
            durationSeconds: 735,
            isFreePreview: true,
            resources: [],
          },
          {
            id: "bls-fs-2",
            title: "Konfigurasi Firebase SDK + TypeScript",
            summary: "Inisialisasi proyek Firebase dan penanganan error terstruktur.",
            videoUrl: "",
            durationLabel: "19:30",
            durationSeconds: 1170,
            isFreePreview: true,
            resources: [],
          },
          {
            id: "bls-fs-3",
            title: "Merancang Koleksi & Security Rules",
            summary: "Membuat aturan akses aman agar data pribadi pengguna selalu terlindungi.",
            videoUrl: "",
            durationLabel: "26:45",
            durationSeconds: 1605,
            isFreePreview: false,
            resources: [],
          },
        ],
      },
      {
        id: "bch-fs-2",
        title: "Bab 2: Autentikasi & CRUD Lengkap",
        lessons: [
          {
            id: "bls-fs-4",
            title: "Google Sign-In & Perlindungan Rute Admin",
            summary: "Implementasi autentikasi aman berbasis peran admin dan siswa.",
            videoUrl: "",
            durationLabel: "31:10",
            durationSeconds: 1870,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-fs-5",
            title: "Operasi CRUD dengan Validasi Ketat",
            summary: "Menulis query efisien dengan batas limit dan pesan error bahasa Indonesia.",
            videoUrl: "",
            durationLabel: "27:20",
            durationSeconds: 1640,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-fs-6",
            title: "Dashboard Admin & Deploy ke Vercel",
            summary: "Menghubungkan form React ke Firestore lalu merilis aplikasi ke Vercel.",
            videoUrl: "",
            durationLabel: "34:00",
            durationSeconds: 2040,
            isFreePreview: false,
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "bcrs-uiux-figma",
    slug: "ui-ux-design-system-figma",
    title: "UI/UX Design System & Prototyping di Figma",
    subtitle:
      "Pelajari cara menyusun wireframe, komponen reusable, Auto Layout, hingga prototipe interaktif standar tim produk digital.",
    description:
      "Kelas video terstruktur bagi pemula dan desainer junior yang ingin meningkatkan kerapian desain antarmuka, membangun library komponen Figma yang konsisten, dan menyiapkan studi kasus portofolio UX.",
    category: "UI/UX Design",
    level: "Pemula",
    thumbnail: "/assets/belajar/uiux-figma.jpg",
    trailerUrl: "",
    price: 199000,
    totalDurationLabel: "3 Jam 15 Menit",
    tools: ["Figma", "Auto Layout", "Design Tokens", "Prototyping"],
    outcomes: [
      "Menyusun user flow dan wireframe dari kebutuhan produk",
      "Membuat komponen tombol, kartu, dan input berbasis varian",
      "Mengatur skala warna, tipografi, dan grid responsif",
      "Merangkai prototipe interaktif untuk pengujian pengguna",
    ],
    instructorId: "",
    isFeatured: false,
    isPublished: true,
    sortOrder: 3,
    chapters: [
      {
        id: "bch-ux-1",
        title: "Bab 1: Riset Ringkas & Wireframing",
        lessons: [
          {
            id: "bls-ux-1",
            title: "Memahami Masalah Pengguna & User Flow",
            summary: "Langkah praktis merumuskan tujuan layar sebelum membuka kanvas desain.",
            videoUrl: "",
            durationLabel: "13:40",
            durationSeconds: 820,
            isFreePreview: true,
            resources: [],
          },
          {
            id: "bls-ux-2",
            title: "Low-Fidelity Wireframe & Hierarki Informasi",
            summary: "Menata prioritas konten agar pengguna langsung paham aksi utama.",
            videoUrl: "",
            durationLabel: "18:20",
            durationSeconds: 1100,
            isFreePreview: true,
            resources: [],
          },
        ],
      },
      {
        id: "bch-ux-2",
        title: "Bab 2: Design System & Prototype",
        lessons: [
          {
            id: "bls-ux-3",
            title: "Membangun Color & Typography Style",
            summary: "Aturan kontras aksesibel dan pasangan ukuran huruf yang proporsional.",
            videoUrl: "",
            durationLabel: "22:05",
            durationSeconds: 1325,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-ux-4",
            title: "Auto Layout, Variants & Component Library",
            summary: "Mempercepat iterasi halaman web dan aplikasi mobile secara konsisten.",
            videoUrl: "",
            durationLabel: "29:15",
            durationSeconds: 1755,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-ux-5",
            title: "Interactive Prototyping & Handoff Developer",
            summary: "Menghubungkan alur layar dan menyiapkan catatan spesifikasi untuk tim dev.",
            videoUrl: "",
            durationLabel: "24:30",
            durationSeconds: 1470,
            isFreePreview: false,
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "bcrs-digital-marketing",
    slug: "digital-marketing-seo-analytics",
    title: "Digital Marketing, SEO Teknis & Content Strategy",
    subtitle:
      "Kuasai riset kata kunci, optimasi website agar mudah ditemukan di Google, serta evaluasi performa kampanye berbasis data.",
    description:
      "Cocok untuk pelaku UMKM, kreator konten, dan staf pemasaran yang ingin mendatangkan trafik organik berkelanjutan melalui konten relevan, struktur SEO on-page yang rapi, dan analitik terukur.",
    category: "Digital Marketing",
    level: "Semua Level",
    thumbnail: "/assets/belajar/digital-marketing.jpg",
    trailerUrl: "",
    price: 179000,
    totalDurationLabel: "2 Jam 50 Menit",
    tools: [
      "Google Search Console",
      "Google Analytics",
      "Keyword Planner",
      "Meta Business Suite",
    ],
    outcomes: [
      "Meriset kata kunci bernilai tinggi sesuai intent audiens",
      "Mengoptimasi metadata, heading, dan kecepatan halaman",
      "Menyusun kalender konten bulanan untuk bisnis atau brand",
      "Membaca laporan trafik dan konversi sederhana",
    ],
    instructorId: "",
    isFeatured: false,
    isPublished: true,
    sortOrder: 4,
    chapters: [
      {
        id: "bch-dm-1",
        title: "Bab 1: Strategi Audiens & SEO On-Page",
        lessons: [
          {
            id: "bls-dm-1",
            title: "Riset Intent Pencarian & Kata Kunci",
            summary: "Membedakan kata kunci informasi, perbandingan, dan transaksional.",
            videoUrl: "",
            durationLabel: "15:10",
            durationSeconds: 910,
            isFreePreview: true,
            resources: [],
          },
          {
            id: "bls-dm-2",
            title: "Optimasi Judul, Meta Description & Heading",
            summary: "Praktik langsung menyusun struktur artikel dan landing page ramah SEO.",
            videoUrl: "",
            durationLabel: "20:25",
            durationSeconds: 1225,
            isFreePreview: true,
            resources: [],
          },
        ],
      },
      {
        id: "bch-dm-2",
        title: "Bab 2: Konten & Evaluasi Data",
        lessons: [
          {
            id: "bls-dm-3",
            title: "Kalender Konten & Copywriting Persuasif",
            summary: "Merancang topik yang menjawab masalah nyata audiens Anda.",
            videoUrl: "",
            durationLabel: "18:45",
            durationSeconds: 1125,
            isFreePreview: false,
            resources: [],
          },
          {
            id: "bls-dm-4",
            title: "Membaca Performa Search Console & Analytics",
            summary: "Mengidentifikasi halaman potensial untuk ditingkatkan peringkatnya.",
            videoUrl: "",
            durationLabel: "21:15",
            durationSeconds: 1275,
            isFreePreview: false,
            resources: [],
          },
        ],
      },
    ],
  },
];
