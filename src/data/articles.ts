import type { Article, Instructor } from "../types/article";

export const ARTICLES: Article[] = [
  {
    id: "art-memulai-belajar-web-development",
    title: "Panduan Memulai Belajar Web Development Secara Terstruktur bagi Pemula",
    slug: "panduan-memulai-belajar-web-development",
    category: "Pemrograman Web",
    publishedAt: "2026-12-05",
    readTimeMinutes: 5,
    excerpt:
      "Pelajari urutan materi yang tepat mulai dari HTML, CSS, JavaScript hingga memilih framework agar proses belajar coding tidak membingungkan.",
    coverImage: "/src/assets/images/article_digital_career_1797174618383.jpg",
    authorLabel: "Tim Redaksi Edukasi ARIDEV STUDIO CREATIVE",
    isPublished: true,
    content: [
      {
        heading: "Mengapa Urutan Belajar Sangat Menentukan?",
        paragraphs: [
          "Banyak pemula yang bersemangat belajar pemrograman web langsung mencoba framework kompleks sebelum memahami cara kerja halaman web di peramban. Akibatnya, ketika muncul kendala tata letak atau kesalahan logika sederhana, proses perbaikan terasa sulit.",
          "Dengan membangun fondasi secara berurutan—dimulai dari struktur HTML semantik, pengaturan tata letak CSS, lalu logika dasar JavaScript—peserta akan lebih mudah memahami mengapa sebuah kode bekerja sebagaimana mestinya.",
        ],
      },
      {
        heading: "Tahapan Belajar yang Direkomendasikan",
        paragraphs: [
          "Langkah pertama adalah membiasakan diri dengan HTML dan CSS responsif agar tampilan halaman tetap nyaman dibaca pada layar ponsel maupun desktop. Setelah itu, pelajari JavaScript untuk menangani interaksi pengguna dan pemanggilan data dari server.",
          "Jika fondasi tersebut sudah mantap, barulah masuk ke penggunaan React.js untuk membangun antarmuka modular serta mempelajari sisi backend dan pengelolaan basis data relasional seperti pada jalur Full-Stack Web Development.",
        ],
      },
      {
        heading: "Pentingnya Praktik Proyek Kecil Secara Konsisten",
        paragraphs: [
          "Membaca dokumentasi atau menonton video tutorial saja tidak cukup untuk membentuk kebiasaan pemecahan masalah. Cobalah membangun proyek nyata berukuran kecil setiap pekan—seperti halaman profil usaha lokal di Sukabumi, katalog produk sederhana, atau aplikasi pencatat tugas.",
        ],
      },
    ],
    seo: {
      title: "Panduan Belajar Web Development Terstruktur untuk Pemula",
      description:
        "Urutan belajar Web Development dari HTML, CSS, JavaScript, hingga React dan backend bagi pemula.",
    },
  },
  {
    id: "art-menyeimbangkan-hard-skills-dan-soft-skills",
    title: "Mengapa Talenta Digital Perlu Menyeimbangkan Hard Skills dan Soft Skills",
    slug: "menyeimbangkan-hard-skills-dan-soft-skills",
    category: "Pengembangan Karier",
    publishedAt: "2026-11-24",
    readTimeMinutes: 4,
    excerpt:
      "Kemampuan menulis kode atau merancang desain perlu diimbangi dengan komunikasi efektif, manajemen waktu, dan pemecahan masalah tim.",
    coverImage: "",
    authorLabel: "Tim Redaksi Edukasi ARIDEV STUDIO CREATIVE",
    isPublished: true,
    content: [
      {
        heading: "Keterampilan Teknis Saja Belum Cukup di Lingkungan Kerja",
        paragraphs: [
          "Dalam proyek pengembangan aplikasi maupun kampanye digital, pekerjaan hampir selalu melibatkan kerja sama lintas peran. Seorang pengembang perlu berdiskusi dengan desainer UI/UX, pemilik usaha, maupun pengelola proyek.",
          "Di sinilah keterampilan komunikasi yang jelas, kemampuan mendengar aktif, serta manajemen waktu berperan menjaga agar solusi teknis benar-benar menjawab kebutuhan pengguna.",
        ],
      },
      {
        heading: "Membangun Kombinasi Kompetensi Sejak Masa Belajar",
        paragraphs: [
          "Melatih soft skills dapat dimulai dari kebiasaan sederhana saat mengikuti kursus atau pelatihan: menjelaskan alur proyek dengan bahasa yang mudah dipahami, mencatat keputusan diskusi, serta mempresentasikan hasil karya di depan kelompok belajar.",
        ],
      },
    ],
    seo: {
      title: "Pentingnya Menyeimbangkan Hard Skills dan Soft Skills Digital",
      description:
        "Pelajari mengapa talenta teknologi dan profesional masa kini perlu memadukan keterampilan teknis dengan komunikasi serta manajemen proyek.",
    },
  },
  {
    id: "art-peluang-pelatihan-digital-sukabumi",
    title: "Mendorong Kesiapan Talenta dan UMKM Melalui Pelatihan Digital di Daerah",
    slug: "peluang-pelatihan-digital-sukabumi",
    category: "Literasi Digital",
    publishedAt: "2026-11-10",
    readTimeMinutes: 4,
    excerpt:
      "Akses pendidikan teknologi yang terstruktur membantu pelajar, perguruan tinggi, serta pelaku usaha daerah beradaptasi dengan kebutuhan ekonomi digital.",
    coverImage: "",
    authorLabel: "Tim Redaksi Edukasi ARIDEV STUDIO CREATIVE",
    isPublished: true,
    content: [
      {
        heading: "Menjembatani Kesenjangan Akses Edukasi Praktis",
        paragraphs: [
          "Kebutuhan akan tenaga terampil di bidang pemrograman, pemasaran digital, dan pengolahan data terus tumbuh tidak hanya di kota besar, tetapi juga di wilayah seperti Sukabumi dan sekitarnya.",
          "Kehadiran program pelatihan yang menggabungkan sesi tatap muka lokal dengan opsi pembelajaran daring membuka kesempatan lebih luas bagi siswa sekolah, mahasiswa, maupun pelaku UMKM untuk meningkatkan kompetensi tanpa harus selalu merantau.",
        ],
      },
      {
        heading: "Kolaborasi Sekolah, Kampus, dan Pelaku Usaha",
        paragraphs: [
          "Melalui workshop tematik, seminar teknologi, serta pelatihan instansi yang disesuaikan dengan kebutuhan masing-masing, peningkatan kompetensi digital dapat berlangsung lebih merata dan berdampak langsung.",
        ],
      },
    ],
    seo: {
      title: "Mendorong Kesiapan Talenta & UMKM Melalui Pelatihan Digital",
      description:
        "Peran pelatihan keterampilan digital dan kolaborasi pendidikan untuk talenta serta pelaku usaha di Sukabumi dan Indonesia.",
    },
  },
];

export const PUBLISHED_ARTICLES = ARTICLES.filter((art) => art.isPublished);

export function getPublishedArticleBySlug(slug: string): Article | undefined {
  return PUBLISHED_ARTICLES.find((art) => art.slug === slug);
}

export {
  INSTRUCTORS,
  VERIFIED_INSTRUCTORS,
  getVerifiedInstructor,
} from "./instructors";

