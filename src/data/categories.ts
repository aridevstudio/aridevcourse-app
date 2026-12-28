import type { Category } from "../types/course";

export const CATEGORIES: Category[] = [
  // HARD SKILLS
  {
    id: "cat-programming-fundamentals",
    name: "Programming Fundamentals",
    slug: "programming-fundamentals",
    pathType: "hard-skills",
    shortDescription:
      "Logika pemrograman, algoritma dasar, struktur data, dan kebiasaan menulis kode yang rapi bagi pemula.",
    longDescription:
      "Jalur dasar bagi peserta yang belum memiliki latar belakang IT untuk memahami cara kerja perangkat lunak, logika kondisional, perulangan, serta pemecahan masalah secara terstruktur.",
    iconName: "Terminal",
    seo: {
      title: "Kursus Programming Fundamentals",
      description:
        "Pelajari dasar pemrograman, logika algoritma, dan struktur data bersama ARIDEV STUDIO CREATIVE di Sukabumi atau secara online.",
    },
  },
  {
    id: "cat-web-development",
    name: "Web Development",
    slug: "web-development",
    pathType: "hard-skills",
    shortDescription:
      "Pembuatan situs web modern yang responsif, cepat, dan terstruktur dari HTML, CSS, hingga logika interaktif.",
    longDescription:
      "Pelajari fondasi pengembangan situs web modern mulai dari tata letak responsif, semantik HTML, arsitektur CSS, hingga integrasi halaman dinamis.",
    iconName: "Globe",
    seo: {
      title: "Kursus Web Development Sukabumi & Online",
      description:
        "Program kursus Web Development praktis dari dasar hingga siap membangun situs web modern di ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-frontend-development",
    name: "Frontend Development",
    slug: "frontend-development",
    pathType: "hard-skills",
    shortDescription:
      "Pengembangan antarmuka web interaktif dengan JavaScript modern, React.js, TypeScript, dan Tailwind CSS.",
    longDescription:
      "Fokus pada perancangan komponen antarmuka yang dapat digunakan ulang, pengelolaan state aplikasi, aksesibilitas web, serta konsumsi API.",
    iconName: "Layout",
    seo: {
      title: "Kursus Frontend Development & React.js",
      description:
        "Kuasai pengembangan antarmuka web modern menggunakan JavaScript, React.js, dan Tailwind CSS melalui latihan proyek nyata.",
    },
  },
  {
    id: "cat-backend-development",
    name: "Backend Development",
    slug: "backend-development",
    pathType: "hard-skills",
    shortDescription:
      "Arsitektur server, pembuatan REST API, autentikasi pengguna, dan integrasi sistem menggunakan Laravel atau Node.js.",
    longDescription:
      "Mempelajari logika sisi server, pengelolaan otorisasi, perancangan endpoint API yang aman, serta pemrosesan data terstruktur.",
    iconName: "Server",
    seo: {
      title: "Kursus Backend Development & API",
      description:
        "Pelajari pengembangan server, perancangan API, dan keamanan aplikasi web bersama mentor di ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-fullstack-development",
    name: "Full-Stack Development",
    slug: "full-stack-development",
    pathType: "hard-skills",
    shortDescription:
      "Penguasaan menyeluruh dari antarmuka frontend, server backend, basis data, hingga deployment aplikasi web.",
    longDescription:
      "Program komprehensif yang menggabungkan keterampilan Frontend dan Backend sehingga peserta mampu merancang, membangun, dan menerbitkan aplikasi web secara utuh.",
    iconName: "Layers",
    seo: {
      title: "Kursus Full-Stack Web Development",
      description:
        "Kursus Full-Stack Web Development terstruktur dari dasar HTML/CSS, React.js, Laravel, hingga deployment aplikasi.",
    },
  },
  {
    id: "cat-python-programming",
    name: "Python Programming",
    slug: "python-programming",
    pathType: "hard-skills",
    shortDescription:
      "Pemrograman Python untuk otomasi alur kerja, pemrosesan data, pengembangan backend, dan dasar komputasi.",
    longDescription:
      "Menguasai sintaks Python yang ringkas dan serbaguna untuk kebutuhan skrip produktivitas, pengolahan berkas, analisis data awal, dan layanan web.",
    iconName: "Code2",
    seo: {
      title: "Kursus Python Programming",
      description:
        "Belajar Python dari nol untuk pemula, mahasiswa, dan profesional bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-data-analysis",
    name: "Data Analysis",
    slug: "data-analysis",
    pathType: "hard-skills",
    shortDescription:
      "Pengolahan, pembersihan, analisis, serta visualisasi data bisnis untuk mendukung pengambilan keputusan.",
    longDescription:
      "Mempelajari teknik membaca pola data, menyusun laporan analitik yang informatif, serta mengolah dataset menggunakan spreadsheet lanjutan, SQL, dan Python.",
    iconName: "BarChart3",
    seo: {
      title: "Pelatihan Data Analysis",
      description:
        "Tingkatkan kemampuan mengolah dan memvisualisasikan data untuk kebutuhan bisnis dan profesional.",
    },
  },
  {
    id: "cat-artificial-intelligence",
    name: "Artificial Intelligence",
    slug: "artificial-intelligence",
    pathType: "hard-skills",
    shortDescription:
      "Pemahaman konsep kecerdasan artifisial, pemanfaatan AI generatif secara produktif, dan dasar machine learning.",
    longDescription:
      "Membantu peserta memahami cara kerja model AI modern, integrasi AI ke dalam alur kerja perangkat lunak, serta etika penggunaannya secara bertanggung jawab.",
    iconName: "Cpu",
    seo: {
      title: "Pelatihan Artificial Intelligence & Produktivitas Digital",
      description:
        "Pelajari dasar Artificial Intelligence dan penerapannya secara praktis di dunia kerja dan pengembangan teknologi.",
    },
  },
  {
    id: "cat-ui-ux-design",
    name: "UI/UX Design",
    slug: "ui-ux-design",
    pathType: "hard-skills",
    shortDescription:
      "Riset pengalaman pengguna, arsitektur informasi, wireframing, sistem desain, dan prototipe interaktif.",
    longDescription:
      "Merancang produk digital yang mudah dipahami pengguna dengan pendekatan berpusat pada manusia, mulai dari pemetaan alur hingga uji ketergunaan.",
    iconName: "PenTool",
    seo: {
      title: "Kursus UI/UX Design",
      description:
        "Belajar riset pengguna, wireframe, design system, dan prototyping antarmuka aplikasi digital secara terstruktur.",
    },
  },
  {
    id: "cat-graphic-design",
    name: "Graphic Design",
    slug: "graphic-design",
    pathType: "hard-skills",
    shortDescription:
      "Prinsip tata letak, tipografi, identitas visual merek, dan materi komunikasi kreatif untuk media digital.",
    longDescription:
      "Mengembangkan kepekaan visual dan keterampilan teknis menyusun konten grafis untuk kebutuhan branding, media sosial, maupun publikasi usaha.",
    iconName: "Palette",
    seo: {
      title: "Kursus Graphic Design & Identitas Visual",
      description:
        "Pelajari prinsip desain grafis, tipografi, dan penyusunan aset visual profesional di ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-digital-marketing",
    name: "Digital Marketing",
    slug: "digital-marketing",
    pathType: "hard-skills",
    shortDescription:
      "Strategi pemasaran digital, optimasi SEO, manajemen konten, dan pengukuran performa kampanye daring.",
    longDescription:
      "Membekali pelaku usaha, UMKM, dan tim pemasaran dengan kerangka kerja pemasaran terukur melalui kanal organik maupun berbayar.",
    iconName: "Megaphone",
    seo: {
      title: "Pelatihan Digital Marketing & SEO",
      description:
        "Pelatihan Digital Marketing praktis untuk meningkatkan visibilitas bisnis dan strategi pemasaran terukur.",
    },
  },
  {
    id: "cat-mobile-development",
    name: "Mobile Development",
    slug: "mobile-development",
    pathType: "hard-skills",
    shortDescription:
      "Pengembangan aplikasi perangkat bergerak Android dan lintas platform dengan antarmuka responsif.",
    longDescription:
      "Mempelajari konsep navigasi seluler, pengelolaan data lokal, serta integrasi layanan API untuk membangun aplikasi ponsel yang andal.",
    iconName: "Smartphone",
    seo: {
      title: "Kursus Mobile Development",
      description:
        "Pelajari dasar hingga praktik pembuatan aplikasi mobile Android dan lintas platform bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-database-management",
    name: "Database Management",
    slug: "database-management",
    pathType: "hard-skills",
    shortDescription:
      "Perancangan skema relasional, kueri SQL yang efisien, normalisasi data, serta integritas penyimpanan.",
    longDescription:
      "Fondasi pengelolaan basis data untuk aplikasi modern agar penyimpanan informasi tetap konsisten, terstruktur, dan mudah dioptimalkan.",
    iconName: "Database",
    seo: {
      title: "Kursus Database Management & SQL",
      description:
        "Pelajari perancangan basis data relasional dan penulisan kueri SQL yang efektif untuk pengembangan aplikasi.",
    },
  },

  // SOFT SKILLS
  {
    id: "cat-public-speaking",
    name: "Public Speaking",
    slug: "public-speaking",
    pathType: "soft-skills",
    shortDescription:
      "Teknik berbicara di depan umum secara terstruktur, percaya diri, dan relevan bagi audiens.",
    longDescription:
      "Melatih penguasaan panggung, artikulasi pesan, pengaturan intonasi, serta teknik mengatasi gugup saat memaparkan ide di hadapan publik.",
    iconName: "Mic",
    seo: {
      title: "Pelatihan Public Speaking Profesional",
      description:
        "Tingkatkan kepercayaan diri dan kemampuan berbicara di depan umum secara terstruktur bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-communication-skills",
    name: "Communication Skills",
    slug: "communication-skills",
    pathType: "soft-skills",
    shortDescription:
      "Komunikasi interpersonal yang jelas dalam tim lintas fungsi, penulisan profesional, dan mendengarkan aktif.",
    longDescription:
      "Membantu profesional dan mahasiswa menyampaikan gagasan teknis maupun bisnis secara efektif dalam diskusi kerja maupun korespondensi.",
    iconName: "MessageSquare",
    seo: {
      title: "Pelatihan Communication Skills",
      description:
        "Asah keterampilan komunikasi profesional, korespondensi kerja, dan komunikasi tim di era digital.",
    },
  },
  {
    id: "cat-leadership",
    name: "Leadership",
    slug: "leadership",
    pathType: "soft-skills",
    shortDescription:
      "Kepemimpinan kolaboratif, pendelegasian tugas yang sehat, serta pengambilan keputusan tim.",
    longDescription:
      "Mempersiapkan individu dan manajer pemula untuk memimpin tim secara efektif, membangun tanggung jawab bersama, dan menjaga arah tujuan.",
    iconName: "Compass",
    seo: {
      title: "Pelatihan Leadership & Kepemimpinan Tim",
      description:
        "Program pengembangan kepemimpinan modern untuk profesional, organisasi, dan koordinator tim.",
    },
  },
  {
    id: "cat-critical-thinking",
    name: "Critical Thinking",
    slug: "critical-thinking",
    pathType: "soft-skills",
    shortDescription:
      "Analisis informasi secara objektif, evaluasi argumen, dan pengambilan kesimpulan berbasis bukti.",
    longDescription:
      "Melatih kemampuan memilah asumsi, mengevaluasi sumber data, serta menyusun keputusan rasional di tengah arus informasi yang cepat.",
    iconName: "SearchCheck",
    seo: {
      title: "Pelatihan Critical Thinking",
      description:
        "Kembangkan kemampuan berpikir kritis dan analitis untuk pengambilan keputusan yang lebih tepat.",
    },
  },
  {
    id: "cat-problem-solving",
    name: "Problem Solving",
    slug: "problem-solving",
    pathType: "soft-skills",
    shortDescription:
      "Kerangka pemecahan masalah kompleks secara sistematis mulai dari identifikasi akar isu hingga eksekusi solusi.",
    longDescription:
      "Membekali peserta dengan metode analisis akar masalah dan penyusunan opsi solusi yang realistis pada proyek maupun operasional tim.",
    iconName: "Puzzle",
    seo: {
      title: "Pelatihan Problem Solving",
      description:
        "Pelajari metode pemecahan masalah terstruktur untuk kebutuhan tim kerja dan proyek digital.",
    },
  },
  {
    id: "cat-team-collaboration",
    name: "Team Collaboration",
    slug: "team-collaboration",
    pathType: "soft-skills",
    shortDescription:
      "Sinergi kerja lintas peran, penyelesaian konflik konstruktif, dan koordinasi jarak jauh maupun tatap muka.",
    longDescription:
      "Meningkatkan efektivitas kerja sama antara tim teknis, desain, dan operasional menggunakan alur komunikasi yang transparan.",
    iconName: "Users",
    seo: {
      title: "Pelatihan Team Collaboration",
      description:
        "Bangun kerja sama tim yang solid dalam lingkungan kerja modern maupun kolaborasi jarak jauh.",
    },
  },
  {
    id: "cat-time-management",
    name: "Time Management",
    slug: "time-management",
    pathType: "soft-skills",
    shortDescription:
      "Prioritisasi pekerjaan, penyusunan jadwal realistis, serta menjaga fokus kerja di lingkungan digital.",
    longDescription:
      "Membantu pelajar dan pekerja mengelola beban tugas harian secara lebih teratur tanpa kelelahan berlebih.",
    iconName: "Clock",
    seo: {
      title: "Pelatihan Time Management",
      description:
        "Pelajari strategi manajemen waktu dan prioritas kerja agar lebih produktif dan terukur.",
    },
  },
  {
    id: "cat-project-management",
    name: "Project Management",
    slug: "project-management",
    pathType: "soft-skills",
    shortDescription:
      "Perencanaan ruang lingkup proyek, pengelolaan tenggat waktu, koordinasi tim, dan evaluasi capaian.",
    longDescription:
      "Mengenalkan prinsip pengelolaan proyek digital secara terstruktur agar tim mampu menyelesaikan target tepat waktu dan sesuai kebutuhan.",
    iconName: "Kanban",
    seo: {
      title: "Pelatihan Project Management Digital",
      description:
        "Kuasai dasar manajemen proyek, penyusunan linimasa, dan koordinasi eksekusi tim secara praktis.",
    },
  },
  {
    id: "cat-digital-entrepreneurship",
    name: "Digital Entrepreneurship",
    slug: "digital-entrepreneurship",
    pathType: "soft-skills",
    shortDescription:
      "Validasi ide produk, perancangan model bisnis digital, dan pengelolaan operasional usaha rintisan.",
    longDescription:
      "Mendampingi calon wirausaha dan pelaku UMKM dalam merumuskan nilai produk serta memanfaatkan kanal digital untuk pertumbuhan bisnis.",
    iconName: "Briefcase",
    seo: {
      title: "Pelatihan Digital Entrepreneurship",
      description:
        "Pelajari dasar kewirausahaan digital, validasi ide bisnis, dan strategi pertumbuhan UMKM.",
    },
  },
  {
    id: "cat-presentation-skills",
    name: "Presentation Skills",
    slug: "presentation-skills",
    pathType: "soft-skills",
    shortDescription:
      "Penyusunan alur materi presentasi yang ringkas, visualisasi poin utama, dan penyampaian persuasif.",
    longDescription:
      "Membantu peserta menyusun paparan proyek, laporan kerja, atau proposal kepada klien maupun pimpinan secara jelas dan meyakinkan.",
    iconName: "Presentation",
    seo: {
      title: "Pelatihan Presentation Skills",
      description:
        "Tingkatkan kualitas penyusunan slide dan penyampaian presentasi profesional bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "cat-creative-thinking",
    name: "Creative Thinking",
    slug: "creative-thinking",
    pathType: "soft-skills",
    shortDescription:
      "Eksplorasi gagasan baru, pendekatan desain berpikir, dan inovasi solusi di bidang kerja masing-masing.",
    longDescription:
      "Mendorong pola pikir terbuka dalam menghasilkan ide segar untuk produk, kampanye, maupun penyelesaian hambatan kerja.",
    iconName: "Lightbulb",
    seo: {
      title: "Pelatihan Creative Thinking",
      description:
        "Latih pola pikir kreatif dan terstruktur untuk menghasilkan ide serta solusi inovatif.",
    },
  },
  {
    id: "cat-career-development",
    name: "Career Development",
    slug: "career-development",
    pathType: "soft-skills",
    shortDescription:
      "Penyusunan CV relevan, portofolio terarah, persiapan wawancara kerja, dan perencanaan jalur karier digital.",
    longDescription:
      "Mendampingi mahasiswa tingkat akhir dan pencari kerja menyusun profil profesional yang menggambarkan kompetensi secara jujur dan kuat.",
    iconName: "TrendingUp",
    seo: {
      title: "Program Career Development & Persiapan Karier",
      description:
        "Persiapkan CV, portofolio, dan wawancara kerja bidang teknologi bersama ARIDEV STUDIO CREATIVE.",
    },
  },
];

export const HARD_SKILL_CATEGORIES = CATEGORIES.filter(
  (c) => c.pathType === "hard-skills"
);

export const SOFT_SKILL_CATEGORIES = CATEGORIES.filter(
  (c) => c.pathType === "soft-skills"
);

export function getCategoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}
