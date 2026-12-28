import type { Course } from "../types/course";

export const COURSES: Course[] = [
  {
    id: "course-fullstack-web-dev",
    title: "Full-Stack Web Development",
    slug: "full-stack-web-development",
    category: "Hard Skills",
    categorySlug: "full-stack-development",
    pathType: "hard-skills",
    description:
      "Pelajari pengembangan aplikasi web menyeluruh mulai dari fondasi HTML & CSS, JavaScript, React.js, Laravel, pengelolaan basis data, hingga deployment.",
    longDescription:
      "Program pembelajaran terstruktur yang membimbing peserta dari dasar pembuatan halaman web statis hingga mampu merancang dan menerbitkan aplikasi web dinamis lengkap dengan antarmuka modern, server API, dan basis data relasional.",
    thumbnail: "/src/assets/images/course_fullstack_dev_1797174618051.jpg",
    visualAccent: "blue",
    level: "Beginner",
    levelLabelId: "Pemula hingga Menengah",
    duration: "16 Minggu (Contoh Durasi)",
    format: ["Online", "Offline", "Hybrid"],
    price: undefined, // Hubungi kami — menunggu konfirmasi harga resmi pemilik
    learningOutcomes: [
      "Membangun halaman web semantik yang responsif di berbagai ukuran layar.",
      "Mengembangkan komponen antarmuka interaktif menggunakan JavaScript dan React.js.",
      "Merancang logika backend dan REST API terstruktur menggunakan Laravel.",
      "Mengelola basis data relasional, autentikasi, serta integrasi API.",
      "Melakukan publikasi aplikasi web (deployment) beserta proyek akhir portofolio.",
    ],
    skillsGained: [
      "HTML5 & CSS3",
      "JavaScript ES6+",
      "React.js",
      "Backend Development",
      "Laravel",
      "Database Management",
      "REST API Integration",
      "Deployment Aplikasi",
    ],
    curriculum: [
      {
        title: "HTML and CSS Fundamentals",
        description:
          "Struktur dokumen semantik, tata letak Flexbox dan Grid, serta prinsip desain web responsif.",
      },
      {
        title: "JavaScript Fundamentals",
        description:
          "Variabel, tipe data, fungsi, manipulasi DOM, event handling, dan pemrograman asinkron.",
      },
      {
        title: "React.js",
        description:
          "Arsitektur berbasis komponen, pengelolaan state, hooks, routing antarmuka, dan konsumsi API.",
      },
      {
        title: "Backend Development",
        description:
          "Konsep client-server, perancangan alur permintaan HTTP, validasi data, dan autentikasi.",
      },
      {
        title: "Laravel",
        description:
          "Penerapan pola MVC, routing, Eloquent ORM, middleware, dan struktur aplikasi backend modern.",
      },
      {
        title: "Database Management",
        description:
          "Perancangan tabel relasional, relasi antar entitas, migrasi skema, serta kueri SQL efisien.",
      },
      {
        title: "API Integration",
        description:
          "Menghubungkan antarmuka frontend dengan layanan backend serta penanganan error secara rapi.",
      },
      {
        title: "Deployment",
        description:
          "Persiapan environment produksi, konfigurasi domain dasar, dan pemeriksaan performa awal.",
      },
      {
        title: "Final Project",
        description:
          "Pembuatan aplikasi web utuh sebagai karya portofolio dengan pendampingan dan tinjauan proyek.",
      },
    ],
    targetParticipants: [
      "Pemula yang ingin memulai karier sebagai pengembang web.",
      "Mahasiswa informatika atau non-IT yang ingin memperkuat praktik pemrograman.",
      "Profesional yang ingin membangun produk digital atau beralih ke bidang teknologi.",
    ],
    prerequisites: [
      "Memiliki laptop pribadi yang dapat menjalankan editor kode dan peramban modern.",
      "Mampu mengoperasikan komputer dasar; pengalaman coding sebelumnya tidak diwajibkan.",
    ],
    faqs: [
      {
        question: "Apakah program ini cocok untuk peserta tanpa pengalaman coding?",
        answer:
          "Ya. Contoh kurikulum dimulai dari HTML, CSS, dan logika dasar JavaScript sebelum masuk ke framework lanjutan.",
      },
      {
        question: "Bagaimana pilihan format belajar yang tersedia?",
        answer:
          "Tersedia pilihan belajar Online interaktif untuk seluruh Indonesia, Offline di area Sukabumi, maupun Hybrid sesuai kesepakatan kelas.",
      },
      {
        question: "Apakah silabus dan biaya dapat disesuaikan untuk kelas privat atau instansi?",
        answer:
          "Ya. Silabus dapat disesuaikan untuk kebutuhan Private Class maupun pelatihan instansi melalui sesi konsultasi.",
      },
    ],
    instructorId: "inst-aji-ramdani",
    isFeatured: true,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Kursus Full-Stack Web Development (React & Laravel)",
      description:
        "Pelajari Full-Stack Web Development dari HTML/CSS, JavaScript, React.js, hingga Laravel dan Database Management secara online atau offline di Sukabumi.",
    },
  },
  {
    id: "course-python-programming",
    title: "Python Programming",
    slug: "python-programming",
    category: "Hard Skills",
    categorySlug: "python-programming",
    pathType: "hard-skills",
    description:
      "Kuasai bahasa pemrograman Python mulai dari dasar algoritma, pengolahan data otomatis, hingga pembuatan skrip praktis untuk kebutuhan kerja.",
    longDescription:
      "Program pelatihan Python yang dirancang ramah bagi pemula namun tetap relevan untuk kebutuhan industri modern, mulai dari logika pemrograman hingga pengolahan data dan otomasi tugas berulang.",
    thumbnail: "",
    visualAccent: "sky",
    level: "Beginner",
    levelLabelId: "Pemula",
    duration: "8 Minggu (Contoh Durasi)",
    format: ["Online", "Offline", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Memahami sintaks dasar Python, struktur kontrol, dan pemrograman modular.",
      "Mengolah file teks, CSV, serta spreadsheet secara otomatis dengan Python.",
      "Menerapkan konsep Object-Oriented Programming (OOP) dasar.",
      "Menyusun proyek otomasi sederhana atau analisis data awal.",
    ],
    skillsGained: [
      "Sintaks & Logika Python",
      "Struktur Data (List, Dict, Set)",
      "File & Data Processing",
      "OOP Dasar",
      "Otomasi Skrip",
    ],
    curriculum: [
      {
        title: "Pengenalan Python & Lingkungan Kerja",
        description: "Instalasi Python, penggunaan editor kode, variabel, dan tipe data dasar.",
      },
      {
        title: "Alur Logika & Fungsi",
        description: "Percabangan kondisional, perulangan, fungsi modular, dan penanganan error.",
      },
      {
        title: "Struktur Data & Pengolahan Berkas",
        description: "Mengelola list, dictionary, pembacaan file CSV/JSON, dan otomasi folder.",
      },
      {
        title: "Pengantar Analisis Data & Proyek Mini",
        description: "Pengenalan library pengolahan data dan penyusunan proyek aplikasi konsol/skrip.",
      },
    ],
    targetParticipants: [
      "Pelajar dan mahasiswa yang ingin mempelajari bahasa pemrograman pertama.",
      "Staf administrasi atau analis yang ingin mengotomatiskan pengolahan data.",
    ],
    prerequisites: [
      "Komputer atau laptop dengan sistem operasi Windows, macOS, atau Linux.",
      "Tidak memerlukan latar belakang pemrograman sebelumnya.",
    ],
    faqs: [
      {
        question: "Mengapa memilih Python untuk pemula?",
        answer:
          "Python memiliki sintaks yang mudah dibaca sehingga peserta dapat fokus memahami logika pemecahan masalah.",
      },
    ],
    instructorId: "inst-aji-ramdani",
    isFeatured: true,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Kursus Python Programming untuk Pemula",
      description:
        "Belajar pemrograman Python secara terstruktur dari dasar hingga proyek otomasi dan pengolahan data di ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "course-frontend-react",
    title: "Frontend Development dengan React.js",
    slug: "frontend-development-react",
    category: "Hard Skills",
    categorySlug: "frontend-development",
    pathType: "hard-skills",
    description:
      "Bangun antarmuka aplikasi web yang cepat, responsif, dan terstruktur menggunakan JavaScript modern, React.js, TypeScript, dan Tailwind CSS.",
    longDescription:
      "Kelas fokus pengembangan antarmuka pengguna modern yang mengajarkan cara menerjemahkan desain UI menjadi komponen web interaktif, aksesibel, dan mudah dipelihara.",
    thumbnail: "",
    visualAccent: "indigo",
    level: "Intermediate",
    levelLabelId: "Menengah",
    duration: "10 Minggu (Contoh Durasi)",
    format: ["Online", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Membangun arsitektur komponen React yang bersih dan dapat digunakan ulang.",
      "Mengelola state, efek samping, dan navigasi multi-halaman secara rapi.",
      "Mengintegrasikan data dari REST API dengan validasi formulir yang baik.",
      "Menerapkan styling responsif dan aksesibilitas dasar menggunakan Tailwind CSS.",
    ],
    skillsGained: [
      "JavaScript ES6+ & TypeScript",
      "React.js Hooks",
      "Tailwind CSS",
      "Konsumsi REST API",
      "Aksesibilitas Antarmuka",
    ],
    curriculum: [
      {
        title: "JavaScript Modern & TypeScript Dasar",
        description: "Destructuring, array methods, fetch API, dan pengenalan tipe data statis.",
      },
      {
        title: "Komponen React & Pengelolaan State",
        description: "Props, state, lifting state up, custom hooks, dan struktur folder proyek.",
      },
      {
        title: "Styling Profesional dengan Tailwind CSS",
        description: "Sistem grid responsif, tipografi terukur, dan komponen UI yang konsisten.",
      },
      {
        title: "Proyek Aplikasi Katalog / Dashboard",
        description: "Membangun antarmuka web lengkap dengan fitur pencarian, filter, dan validasi form.",
      },
    ],
    targetParticipants: [
      "Peserta yang sudah memahami dasar HTML, CSS, dan JavaScript.",
      "Desainer UI atau pengembang pemula yang ingin mendalami React.js.",
    ],
    prerequisites: [
      "Pemahaman dasar HTML, CSS, dan dasar JavaScript.",
    ],
    faqs: [
      {
        question: "Apakah materi mencakup TypeScript?",
        answer:
          "Ya, pengenalan TypeScript disertakan agar peserta terbiasa menulis kode frontend yang lebih aman dan terstruktur.",
      },
    ],
    instructorId: "inst-aji-ramdani",
    isFeatured: true,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Kursus Frontend Development React.js",
      description:
        "Pelajari React.js, TypeScript, dan Tailwind CSS untuk membangun antarmuka web modern bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "course-ui-ux-design",
    title: "UI/UX Design & Product Prototyping",
    slug: "ui-ux-design-prototyping",
    category: "Hard Skills",
    categorySlug: "ui-ux-design",
    pathType: "hard-skills",
    description:
      "Pelajari proses perancangan produk digital mulai dari riset kebutuhan pengguna, wireframe, design system, hingga prototipe interaktif.",
    longDescription:
      "Program ini membantu peserta memahami bagaimana sebuah aplikasi atau situs web dirancang agar tidak hanya enak dilihat, tetapi juga mudah digunakan dan efektif menyelesaikan masalah pengguna.",
    thumbnail: "",
    visualAccent: "slate",
    level: "Beginner",
    levelLabelId: "Pemula hingga Menengah",
    duration: "8 Minggu (Contoh Durasi)",
    format: ["Online", "Offline", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Melakukan wawancara pengguna sederhana dan menyusun alur pengguna (user flow).",
      "Membuat wireframe struktur halaman dengan hierarki informasi yang jelas.",
      "Menyusun design system mencakup warna, tipografi, dan komponen UI.",
      "Menghasilkan prototipe interaktif siap uji bersama studi kasus portofolio.",
    ],
    skillsGained: [
      "User Research Dasar",
      "Wireframing",
      "Visual Hierarchy",
      "Design System",
      "Interactive Prototyping",
    ],
    curriculum: [
      {
        title: "Fondasi UX & Pemetaan Masalah Pengguna",
        description: "Memahami pola perilaku pengguna, user persona, dan penyusunan user flow.",
      },
      {
        title: "Arsitektur Informasi & Wireframing",
        description: "Merancang struktur tata letak aplikasi web dan mobile sebelum masuk tahap visual.",
      },
      {
        title: "UI Design, Tipografi, & Sistem Komponen",
        description: "Menerapkan kontras yang aksesibel, grid, serta komponen desain yang konsisten.",
      },
      {
        title: "Prototyping & Penyusunan Studi Kasus",
        description: "Membuat prototipe interaktif serta dokumentasi studi kasus untuk portofolio.",
      },
    ],
    targetParticipants: [
      "Pemula yang tertarik berkarier di bidang UI/UX Design.",
      "Developer atau pemilik produk yang ingin meningkatkan kualitas pengalaman pengguna.",
    ],
    prerequisites: [
      "Tidak memerlukan latar belakang desain grafis sebelumnya.",
    ],
    faqs: [
      {
        question: "Apakah hasil belajar berupa studi kasus portofolio?",
        answer:
          "Ya, setiap peserta didorong menyusun satu studi kasus desain dari tahap riset awal hingga prototipe.",
      },
    ],
    instructorId: "inst-aji-ramdani",
    isFeatured: true,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Kursus UI/UX Design & Prototyping",
      description:
        "Belajar UI/UX Design dari riset pengguna, wireframing, hingga design system di ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "course-digital-marketing",
    title: "Digital Marketing & Strategi SEO Terapan",
    slug: "digital-marketing-strategi-seo",
    category: "Hard Skills",
    categorySlug: "digital-marketing",
    pathType: "hard-skills",
    description:
      "Rancang strategi pemasaran digital yang terukur melalui optimasi mesin pencari (SEO), konten edukatif, dan analisis performa kampanye.",
    longDescription:
      "Dirancang untuk pelaku usaha, UMKM, mahasiswa, dan staf pemasaran agar mampu membangun kehadiran digital yang konsisten, mendatangkan calon pelanggan relevan, serta membaca metrik evaluasi dengan tepat.",
    thumbnail: "",
    visualAccent: "blue",
    level: "Beginner",
    levelLabelId: "Pemula hingga Menengah",
    duration: "6 Minggu (Contoh Durasi)",
    format: ["Online", "Offline", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Menentukan target audiens dan pesan nilai jual produk atau jasa.",
      "Melakukan riset kata kunci lokal maupun nasional untuk strategi SEO.",
      "Menyusun kalender konten yang terarah untuk media sosial dan artikel blog.",
      "Membaca data lalu lintas dasar untuk mengevaluasi efektivitas promosi.",
    ],
    skillsGained: [
      "Riset Kata Kunci & SEO",
      "Content Marketing",
      "Copywriting Dasar",
      "Strategi Media Sosial",
      "Analisis Performa Digital",
    ],
    curriculum: [
      {
        title: "Fondasi Pemasaran Digital & Customer Journey",
        description: "Memetakan alur calon pelanggan dari tahap pengenalan hingga konsultasi atau pembelian.",
      },
      {
        title: "Optimasi SEO On-Page & Konten Lokal",
        description: "Menyusun struktur halaman dan artikel agar mudah ditemukan di mesin pencari.",
      },
      {
        title: "Manajemen Konten & Copywriting Praktis",
        description: "Menulis pesan promosi yang jelas, jujur, dan relevan untuk audiens Indonesia.",
      },
      {
        title: "Evaluasi Metrik & Rencana Aksi Bisnis",
        description: "Mengukur capaian kampanye dan menyusun rencana pemasaran bulanan.",
      },
    ],
    targetParticipants: [
      "Pelaku UMKM dan pemilik bisnis di Sukabumi maupun kota lainnya.",
      "Staf marketing atau mahasiswa yang ingin menguasai strategi pemasaran daring.",
    ],
    prerequisites: [
      "Terbiasa menggunakan internet dan media sosial dasar.",
    ],
    faqs: [
      {
        question: "Bisakah peserta langsung menggunakan studi kasus bisnis sendiri?",
        answer:
          "Sangat dianjurkan. Peserta dapat mempraktikkan langsung penyusunan strategi pada usaha atau proyek masing-masing.",
      },
    ],
    instructorId: "inst-aji-ramdani",
    isFeatured: true,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Pelatihan Digital Marketing & Strategi SEO",
      description:
        "Pelajari strategi Digital Marketing, riset kata kunci SEO, dan pemasaran konten untuk bisnis dan karier profesional.",
    },
  },
  {
    id: "course-public-speaking",
    title: "Public Speaking & Presentasi Profesional",
    slug: "public-speaking-presentasi-profesional",
    category: "Soft Skills",
    categorySlug: "public-speaking",
    pathType: "soft-skills",
    description:
      "Kembangkan keberanian, struktur penyampaian gagasan, serta teknik presentasi yang meyakinkan untuk rapat kerja, seminar, maupun wawancara.",
    longDescription:
      "Pelatihan soft skills yang memadukan latihan vokal, penyusunan alur cerita paparan, bahasa tubuh yang tenang, serta simulasi tanya jawab di hadapan audiens.",
    thumbnail: "",
    visualAccent: "navy",
    level: "Beginner",
    levelLabelId: "Semua Tingkatan",
    duration: "4 Minggu (Contoh Durasi)",
    format: ["Online", "Offline", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Mengelola rasa gugup sebelum dan saat berbicara di depan forum.",
      "Menyusun kerangka presentasi yang runtut agar mudah diikuti pendengar.",
      "Menggunakan intonasi suara, jeda, dan kontak mata secara efektif.",
      "Menjawab pertanyaan audiens secara tenang dan terstruktur.",
    ],
    skillsGained: [
      "Struktur Paparan Ide",
      "Teknik Vokal & Intonasi",
      "Penguasaan Forum",
      "Desain Poin Presentasi",
      "Penanganan Tanya Jawab",
    ],
    curriculum: [
      {
        title: "Mindset Komunikasi & Mengelola Rasa Gugup",
        description: "Teknik pernapasan, persiapan sebelum tampil, dan mengenali audiens.",
      },
      {
        title: "Menyusun Kerangka Pesan yang Jelas",
        description: "Pembukaan yang menarik perhatian, alur isi utama, dan penutup yang berkesan.",
      },
      {
        title: "Bahasa Tubuh & Penyampaian Slide",
        description: "Menyelaraskan gestur, ekspresi, serta tampilan materi visual presentasi.",
      },
      {
        title: "Simulasi Presentasi & Umpan Balik",
        description: "Praktik presentasi langsung dengan evaluasi konstruktif untuk peningkatan tiap peserta.",
      },
    ],
    targetParticipants: [
      "Mahasiswa, guru, staf perusahaan, maupun pimpinan tim.",
      "Talenta teknis yang ingin lebih percaya diri mempresentasikan hasil karyanya.",
    ],
    prerequisites: [
      "Terbuka untuk umum tanpa prasyarat khusus.",
    ],
    faqs: [
      {
        question: "Apakah pelatihan tersedia untuk kelas instansi atau perusahaan?",
        answer:
          "Ya, materi public speaking dan komunikasi profesional sering diselenggarakan secara khusus untuk tim perusahaan maupun institusi pendidikan.",
      },
    ],
    instructorId: "inst-annisa-ramlan",
    isFeatured: true,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Pelatihan Public Speaking & Presentasi Profesional",
      description:
        "Latih kemampuan berbicara di depan umum dan menyusun presentasi profesional bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "course-data-analysis",
    title: "Data Analysis & Visualisasi Bisnis",
    slug: "data-analysis-visualisasi-bisnis",
    category: "Hard Skills",
    categorySlug: "data-analysis",
    pathType: "hard-skills",
    description:
      "Olah data mentah menjadi laporan bisnis yang bermakna menggunakan spreadsheet lanjutan, SQL dasar, serta prinsip visualisasi data.",
    longDescription:
      "Program pelatihan yang menekankan cara membaca angka secara kritis, membersihkan dataset, melakukan kueri data, dan merangkum temuan untuk membantu keputusan tim.",
    thumbnail: "",
    visualAccent: "sky",
    level: "Beginner",
    levelLabelId: "Pemula hingga Menengah",
    duration: "8 Minggu (Contoh Durasi)",
    format: ["Online", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Membersihkan dan merapikan data mentah sebelum dianalisis.",
      "Menggunakan rumus analisis spreadsheet dan kueri SQL dasar.",
      "Memilih jenis grafik yang tepat agar laporan mudah dibaca pengambil keputusan.",
      "Menyusun laporan analisis data singkat berbasis studi kasus nyata.",
    ],
    skillsGained: [
      "Data Cleaning",
      "Spreadsheet Analitik",
      "SQL Query Dasar",
      "Visualisasi Data",
      "Pelaporan Bisnis",
    ],
    curriculum: [
      {
        title: "Pemahaman Data & Pembersihan Dataset",
        description: "Mengidentifikasi duplikasi, data kosong, dan format data yang tidak konsisten.",
      },
      {
        title: "Analisis dengan Spreadsheet & Pivot",
        description: "Fungsi agregasi, lookup, tabel pivot, dan ringkasan metrik operasional.",
      },
      {
        title: "Dasar SQL untuk Pengambilan Data",
        description: "Select, filter, pengelompokan, dan penggabungan tabel sederhana.",
      },
      {
        title: "Storytelling dengan Grafik & Dashboard",
        description: "Menyajikan insight data secara ringkas, objektif, dan bebas bias visual.",
      },
    ],
    targetParticipants: [
      "Profesional operasional, administrasi, pemasaran, maupun mahasiswa.",
    ],
    prerequisites: [
      "Terbiasa menggunakan aplikasi spreadsheet dasar (Excel atau Google Sheets).",
    ],
    faqs: [
      {
        question: "Apakah harus mahir matematika tinggi untuk mengikuti kelas ini?",
        answer:
          "Tidak. Fokus kelas adalah logika pengolahan data, ketelitian membaca metrik, serta penggunaan alat analitik praktis.",
      },
    ],
    instructorId: "inst-annisa-ramlan",
    isFeatured: false,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Kursus Data Analysis & Visualisasi Bisnis",
      description:
        "Pelajari pengolahan data, kueri SQL dasar, dan penyusunan laporan visual yang informatif untuk dunia kerja.",
    },
  },
  {
    id: "course-project-management",
    title: "Project Management & Kolaborasi Tim Digital",
    slug: "project-management-kolaborasi-tim",
    category: "Soft Skills",
    categorySlug: "project-management",
    pathType: "soft-skills",
    description:
      "Kelola ruang lingkup proyek, pembagian tugas, komunikasi lintas divisi, dan evaluasi progres tim secara sistematis.",
    longDescription:
      "Membekali koordinator proyek, pemimpin tim, maupun kreator independen dengan kerangka perencanaan dan eksekusi proyek yang realistis dan kolaboratif.",
    thumbnail: "",
    visualAccent: "slate",
    level: "Intermediate",
    levelLabelId: "Menengah",
    duration: "5 Minggu (Contoh Durasi)",
    format: ["Online", "Offline", "Hybrid"],
    price: undefined,
    learningOutcomes: [
      "Merumuskan tujuan proyek, ruang lingkup, dan indikator keberhasilan secara jelas.",
      "Memecah pekerjaan besar menjadi tugas terukur beserta estimasi waktu.",
      "Memfasilitasi koordinasi tim serta mitigasi hambatan selama pengerjaan.",
    ],
    skillsGained: [
      "Perencanaan Ruang Lingkup",
      "Alur Kerja Agile & Kanban",
      "Manajemen Risiko Dasar",
      "Komunikasi Pemangku Kepentingan",
    ],
    curriculum: [
      {
        title: "Inisiasi & Perencanaan Proyek",
        description: "Menyusun tujuan, batasan proyek, serta pemetaan kebutuhan tim.",
      },
      {
        title: "Penjadwalan & Papan Kerja Kolaboratif",
        description: "Menyusun linimasa realistis dan memantau status tugas secara transparan.",
      },
      {
        title: "Komunikasi Tim & Evaluasi Hasil",
        description: "Menjalankan sinkronisasi singkat, menyelesaikan kendala, dan menutup proyek.",
      },
    ],
    targetParticipants: [
      "Team lead, koordinator acara, freelancer, dan staf operasional perusahaan.",
    ],
    prerequisites: [
      "Pengalaman terlibat dalam proyek tim atau organisasi menjadi nilai tambah.",
    ],
    faqs: [
      {
        question: "Apakah materi bisa diterapkan di luar proyek IT?",
        answer:
          "Ya, prinsip manajemen proyek dapat diterapkan untuk proyek kreatif, acara, edukasi, maupun operasional bisnis.",
      },
    ],
    instructorId: "inst-annisa-ramlan",
    isFeatured: false,
    isPublished: true,
    isSampleCurriculum: true,
    seo: {
      title: "Pelatihan Project Management & Kolaborasi Tim",
      description:
        "Pelajari teknik perencanaan, penjadwalan, dan koordinasi proyek tim secara terstruktur dan efektif.",
    },
  },
  // Unpublished draft course — must NOT appear publicly
  {
    id: "course-draft-internal",
    title: "Draft Program Internal (Belum Dipublikasikan)",
    slug: "draft-program-internal",
    category: "Hard Skills",
    categorySlug: "artificial-intelligence",
    pathType: "hard-skills",
    description: "Program sedang dalam tahap penyusunan silabus internal.",
    longDescription: "Konten belum dipublikasikan ke katalog publik.",
    thumbnail: "",
    level: "Intermediate",
    levelLabelId: "Menengah",
    duration: "Belum ditentukan",
    format: ["Online"],
    learningOutcomes: [],
    skillsGained: [],
    curriculum: [],
    targetParticipants: [],
    prerequisites: [],
    faqs: [],
    isFeatured: false,
    isPublished: false,
    isSampleCurriculum: true,
    seo: {
      title: "Draft Program",
      description: "Draft internal.",
    },
  },
];

export const PUBLISHED_COURSES = COURSES.filter((course) => course.isPublished);

export function getPublishedCourseBySlug(slug: string): Course | undefined {
  return PUBLISHED_COURSES.find((course) => course.slug === slug);
}

export function getPublishedCoursesByCategorySlug(
  categorySlug: string
): Course[] {
  return PUBLISHED_COURSES.filter(
    (course) =>
      course.categorySlug === categorySlug ||
      (categorySlug === "hard-skills" && course.pathType === "hard-skills") ||
      (categorySlug === "soft-skills" && course.pathType === "soft-skills")
  );
}
