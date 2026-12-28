export type GalleryCategory =
  | "Portofolio Seminar UI/UX"
  | "Kelas Tatap Muka"
  | "Workshop & Seminar"
  | "Mentoring"
  | "Karya & Kolaborasi";

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  location: string;
  dateLabel: string;
  caption: string;
  image: string;
  /** Web-compatible JPEG source when the original asset is .heic */
  webSrc?: string;
  orientation?: "landscape" | "portrait";
  objectPosition?: string;
  alt: string;
}

export interface PortfolioHighlight {
  id: string;
  kicker: string;
  title: string;
  theme: string;
  dateLabel: string;
  location: string;
  roleLabel: string;
  partners: string;
  speaker: string;
  summary: string;
  eventSlug: string;
  photos: GalleryItem[];
}

export const SEMINAR_UIUX_PHOTOS: GalleryItem[] = [
  {
    id: "sem-uiux-foto-bersama-banner",
    title: "Foto Bersama Peserta, Panitia & Pemateri",
    category: "Portofolio Seminar UI/UX",
    location: "SALUT Cendekia Sukabumi",
    dateLabel: "19 Oktober 2025",
    orientation: "landscape",
    objectPosition: "object-[50%_42%]",
    caption:
      "Kebersamaan peserta, panitia KBM UT, tim ARIDEV STUDIO, dan pemateri di depan backdrop Seminar Nasional Hybrid UI/UX Solusinya with Figma.",
    image: "/assets/aistudio/20251019_114258_cfd070b9.jpg",
    alt: "Foto bersama peserta, panitia, dan pemateri Seminar Nasional Hybrid UI/UX Desain di depan backdrop KBM UT x ARIDEV STUDIO x codingin",
  },
  {
    id: "sem-uiux-ruang-peserta",
    title: "Suasana Ruangan Peserta Seminar",
    category: "Portofolio Seminar UI/UX",
    location: "SALUT Cendekia Sukabumi",
    dateLabel: "19 Oktober 2025",
    orientation: "landscape",
    objectPosition: "object-[50%_48%]",
    caption:
      "Peserta luring mengikuti rangkaian pemaparan materi UI/UX Desain secara interaktif di aula Sentra Layanan Universitas Terbuka Cendekia Sukabumi.",
    image: "/assets/aistudio/20251019_112208_f6a37c25.heic",
    webSrc: "/assets/aistudio/20251019_112208_f6a37c25.jpg",
    alt: "Dokumentasi peserta di ruang seminar SALUT Universitas Terbuka Cendekia Sukabumi",
  },
  {
    id: "sem-uiux-pemateri-azra",
    title: "Pemaparan Materi Fundamental UI/UX",
    category: "Portofolio Seminar UI/UX",
    location: "SALUT Cendekia Sukabumi",
    dateLabel: "19 Oktober 2025",
    orientation: "portrait",
    objectPosition: "object-[50%_30%]",
    caption:
      "Pemateri Azra Hudaya menjelaskan perbedaan mendasar UI dan UX menggunakan analogi visual agar mudah dipahami peserta tanpa latar belakang coding.",
    image: "/assets/aistudio/20251019_101633_8dbe51be.jpg",
    alt: "Pemateri Azra Hudaya menyampaikan materi Apa Itu UI dan UX di depan layar proyektor",
  },
  {
    id: "sem-uiux-sambutan-aridev",
    title: "Koordinasi & Pembukaan oleh ARIDEV STUDIO",
    category: "Portofolio Seminar UI/UX",
    location: "SALUT Cendekia Sukabumi",
    dateLabel: "19 Oktober 2025",
    orientation: "portrait",
    objectPosition: "object-[50%_20%]",
    caption:
      "Perwakilan ARIDEV STUDIO selaku Co-Organizer memandu rangkaian acara serta memperkenalkan materi dan apresiasi pembelajaran UI/UX Design.",
    image: "/assets/aistudio/20251019_092347_c83f4161.heic",
    webSrc: "/assets/aistudio/20251019_092347_c83f4161.jpg",
    alt: "Perwakilan panitia ARIDEV STUDIO menyampaikan sambutan di depan layar Seminar Nasional",
  },
  {
    id: "sem-uiux-penyerahan-apresiasi",
    title: "Penyerahan Apresiasi Brand Creative UI/UX",
    category: "Portofolio Seminar UI/UX",
    location: "SALUT Cendekia Sukabumi",
    dateLabel: "19 Oktober 2025",
    orientation: "portrait",
    objectPosition: "object-[50%_28%]",
    caption:
      "Momen simbolis penyerahan paket apresiasi Brand Creative UI/UX Design bersama pimpinan SALUT Cendekia Sukabumi, pemateri, dan perwakilan ARIDEV STUDIO.",
    image: "/assets/aistudio/20251019_093044_1__2326ecea.heic",
    webSrc: "/assets/aistudio/20251019_093044_1__2326ecea.jpg",
    alt: "Serah terima paket apresiasi Brand Creative UI/UX Design di panggung seminar nasional",
  },
  {
    id: "sem-uiux-tim-kolaborasi",
    title: "Tim Kolaborasi KBM UT × ARIDEV STUDIO × codingin",
    category: "Portofolio Seminar UI/UX",
    location: "SALUT Cendekia Sukabumi",
    dateLabel: "19 Oktober 2025",
    orientation: "portrait",
    objectPosition: "object-[50%_28%]",
    caption:
      "Potret tim panitia dan kolaborator lintas komunitas seusai pelaksanaan Seminar Nasional Hybrid UI/UX Desain dengan Figma.",
    image: "/assets/aistudio/20251019_120126_58230b67.heic",
    webSrc: "/assets/aistudio/20251019_120126_58230b67.jpg",
    alt: "Foto bersama tim panitia KBM UT, ARIDEV STUDIO, dan codingin di depan banner seminar",
  },
];

export const SEMINAR_UIUX_PORTFOLIO: PortfolioHighlight = {
  id: "portfolio-seminar-nasional-uiux",
  kicker: "Portofolio Kegiatan",
  title: "Seminar Nasional Hybrid UI/UX Desain with Figma",
  theme:
    "Ingin Terjun ke Dunia Digital! Tapi Tidak Bisa Coding? UI/UX Solusinya with Figma",
  dateLabel: "19 Oktober 2025",
  location: "SALUT Cendekia Sukabumi · Hybrid",
  roleLabel: "Co-Organizer · ARIDEV STUDIO",
  partners: "Organizer: KBM UT Cendekia Sukabumi · Community Partner: codingin",
  speaker: "Azra Hudaya",
  summary:
    "Kolaborasi seminar nasional secara hybrid yang membekali peserta pemahaman konsep UI/UX Design dan pengenalan perancangan antarmuka dengan Figma sebagai pintu masuk berkarier di dunia digital tanpa wajib menguasai coding sejak awal.",
  eventSlug: "seminar-nasional-ui-ux-desain-figma",
  photos: SEMINAR_UIUX_PHOTOS,
};

export const WEBINAR_CAREER_GROWTH_PHOTO: GalleryItem = {
  id: "webinar-bsb6-career-growth",
  title: "Webinar Belajar Sambil Beramal Season 6: Dari Freelancer ke Founder",
  category: "Workshop & Seminar",
  location: "Online · Kolaborasi GDG Bandung",
  dateLabel: "23 Februari 2026",
  orientation: "portrait",
  caption:
    "Aji Ramdani (Founder PT ARIDEV STUDIO CREATIVE) sebagai pembicara sesi Career Growth in Digital Industry dalam rangkaian Webinar Belajar Sambil Beramal Season 6 bersama GDG Bandung, Binary Nusantara, BandungDev, MXperience Club, Logitech, dan Nawaetu.",
  image:
    "/assets/aistudio/Career_Growth_in_Digital_Industry-_Dari_Freelancer_ke_Founder___Want_to_make_your_Ramadan_more__94283e8a.webp",
  alt: "Poster Webinar Belajar Sambil Beramal Season 6 bertema Career Growth in Digital Industry: Dari Freelancer ke Founder bersama Aji Ramdani, Founder PT ARIDEV STUDIO CREATIVE",
};

export interface CareerWebinarPortfolio {
  id: string;
  kicker: string;
  title: string;
  tagline: string;
  dateLabel: string;
  timeLabel: string;
  formatLabel: string;
  speaker: string;
  speakerRole: string;
  organizers: string;
  supporters: string;
  summary: string;
  eventSlug: string;
  poster: GalleryItem;
}

export const WEBINAR_CAREER_GROWTH_PORTFOLIO: CareerWebinarPortfolio = {
  id: "portfolio-webinar-bsb6-career-growth",
  kicker: "Portofolio Webinar · Season 6",
  title: "Career Growth in Digital Industry: Dari Freelancer ke Founder",
  tagline: "Belajar Sambil Beramal · Level Up Your Skill, Scale Up Your Charity.",
  dateLabel: "Senin, 23 Februari 2026",
  timeLabel: "14:45 – 16:00 WIB",
  formatLabel: "Online Webinar",
  speaker: "Aji Ramdani",
  speakerRole: "Founder PT ARIDEV STUDIO CREATIVE",
  organizers:
    "Google Developer Group Bandung · Binary Nusantara · BandungDev · MXperience Club",
  supporters: "Supported By: Logitech · Nawaetu",
  summary:
    "Sesi berbagi pengalaman membangun perjalanan karier di industri digital—dari mengerjakan proyek freelance hingga merintis dan mengelola studio kreatif serta layanan edukasi teknologi.",
  eventSlug: "webinar-career-growth-freelancer-ke-founder",
  poster: WEBINAR_CAREER_GROWTH_PHOTO,
};

export const PERSONAL_BRANDING_SEMINAR_PHOTO: GalleryItem = {
  id: "sem-personal-branding-family-gathering",
  title:
    "Pemateri: Keputusan & Tanggung Jawab dalam Membangun Personal Branding",
  category: "Workshop & Seminar",
  location: "Seminar Family Gathering Restex",
  dateLabel: "Dokumentasi Pemateri",
  orientation: "landscape",
  objectPosition: "object-[50%_40%]",
  caption:
    "Aji Ramdani menerima sertifikat pemateri seusai membawakan materi Keputusan & Tanggung Jawab dalam Membangun Personal Branding pada agenda Seminar Family Gathering bersama peserta dan panitia.",
  image:
    "/assets/aistudio/Pemateri__Keputusan___Tanggung_Jawab_dalam_membangun_Personal_Branding___Seminar_Family_Gatherin_fe5869d0.jpg",
  alt: "Foto bersama pemateri Aji Ramdani memegang sertifikat bersama peserta Seminar Family Gathering Restex bertema Keputusan dan Tanggung Jawab dalam Membangun Personal Branding",
};

export interface PersonalBrandingPortfolio {
  id: string;
  kicker: string;
  title: string;
  eventTitle: string;
  location: string;
  speaker: string;
  summary: string;
  eventSlug: string;
  photo: GalleryItem;
}

export const PERSONAL_BRANDING_PORTFOLIO: PersonalBrandingPortfolio = {
  id: "portfolio-seminar-personal-branding",
  kicker: "Portofolio Pemateri",
  title: "Keputusan & Tanggung Jawab dalam Membangun Personal Branding",
  eventTitle: "Seminar Family Gathering · Restex",
  location: "Tatap Muka · Dokumentasi Kegiatan",
  speaker: "Aji Ramdani · Founder ARIDEV STUDIO CREATIVE",
  summary:
    "Sesi pemaparan strategis mengenai pentingnya keputusan sadar, konsistensi karya, dan tanggung jawab profesional dalam membangun personal branding yang autentik bagi pelajar, mahasiswa, dan kreator muda.",
  eventSlug: "seminar-personal-branding-family-gathering",
  photo: PERSONAL_BRANDING_SEMINAR_PHOTO,
};

export const LPK_KEN_TRAINING_PHOTO: GalleryItem = {
  id: "lpk-ken-pelatihan-uiux-2025",
  title: "Instruktur Tamu: Pelatihan UI/UX Desain di LPK KEN",
  category: "Workshop & Seminar",
  location: "LPK KEN · PPKD Jakarta Barat",
  dateLabel: "17 November 2025",
  orientation: "portrait",
  objectPosition: "object-[50%_64%]",
  caption:
    "Mentor Aji Ramdani diundang oleh LPK Kolaborasi Edukasi Nusantara (LPK KEN) di PPKD Jakarta Barat untuk membawakan materi UI/UX Desain, termasuk penyusunan Low-Fidelity Wireframes dan praktik langsung peserta di Figma.",
  image: "/assets/aistudio/IMG_0318_8ed985b5.HEIC",
  webSrc: "/assets/aistudio/IMG_0318_8ed985b5.jpg",
  alt: "Mentor Aji Ramdani mengisi pelatihan UI/UX Desain materi Low-Fidelity Wireframes di ruang laboratorium komputer LPK Kolaborasi Edukasi Nusantara (LPK KEN) PPKD Jakarta Barat",
};

export interface LpkKenPortfolio {
  id: string;
  kicker: string;
  title: string;
  dateLabel: string;
  location: string;
  speaker: string;
  organizer: string;
  summary: string;
  eventSlug: string;
  photo: GalleryItem;
}

export const LPK_KEN_PORTFOLIO: LpkKenPortfolio = {
  id: "portfolio-pelatihan-uiux-lpk-ken",
  kicker: "Portofolio Pelatihan",
  title: "Pelatihan UI/UX Desain — LPK KEN (Kolaborasi Edukasi Nusantara)",
  dateLabel: "17 November 2025",
  location: "PPKD Jakarta Barat · Tatap Muka",
  speaker: "Aji Ramdani · Mentor & Founder ARIDEV STUDIO CREATIVE",
  organizer: "LPK Kolaborasi Edukasi Nusantara (LPK KEN)",
  summary:
    "Mentor Aji Ramdani diundang sebagai pengisi pelatihan UI/UX Desain di LPK KEN untuk membimbing peserta memahami struktur antarmuka, hierarki informasi, dan pembuatan Low-Fidelity Wireframes melalui praktik langsung di ruang komputer.",
  eventSlug: "pelatihan-ui-ux-desain-lpk-ken",
  photo: LPK_KEN_TRAINING_PHOTO,
};

export const GALLERY_ITEMS: GalleryItem[] = [
  ...SEMINAR_UIUX_PHOTOS,
  WEBINAR_CAREER_GROWTH_PHOTO,
  LPK_KEN_TRAINING_PHOTO,
  PERSONAL_BRANDING_SEMINAR_PHOTO,
  {
    id: "gal-mentoring-studio",
    title: "Pendampingan Praktik Desain & Web di Studio",
    category: "Mentoring",
    location: "Sukabumi",
    dateLabel: "Dokumentasi Studio",
    orientation: "landscape",
    caption:
      "Sesi mentoring tatap muka kelompok kecil membahas struktur antarmuka web dan alur kode secara langsung bersama pembimbing.",
    image: "/src/assets/images/hero_coding_studio_1797174617989.jpg",
    alt: "Mentor membimbing peserta kelas tatap muka di meja diskusi ARIDEV STUDIO CREATIVE",
  },
  {
    id: "gal-bootcamp-arsitektur",
    title: "Bootcamp Intensif Arsitektur Aplikasi & Backend",
    category: "Kelas Tatap Muka",
    location: "Sukabumi",
    dateLabel: "Program Intensif",
    orientation: "landscape",
    caption:
      "Peserta membedah arsitektur layanan backend, integrasi basis data, dan tinjauan kode bersama mentor industri.",
    image: "/src/assets/images/gallery_bootcamp_coding_1797175701070.jpg",
    alt: "Sesi kelas intensif pemrograman dengan mentor menjelaskan diagram arsitektur di layar",
  },
  {
    id: "gal-workshop-softskills",
    title: "Workshop Komunikasi Efektif & Presentasi Profesional",
    category: "Workshop & Seminar",
    location: "Sukabumi",
    dateLabel: "Pelatihan Soft Skills",
    orientation: "landscape",
    caption:
      "Latihan penyampaian gagasan terstruktur dan teknik presentasi di hadapan forum kerja serta klien.",
    image: "/src/assets/images/gallery_softskills_workshop_1797175700756.jpg",
    alt: "Workshop komunikasi dan presentasi profesional bersama peserta diskusi di studio",
  },
  {
    id: "gal-kolaborasi-uiux",
    title: "Sesi Review Design System & Analitik Produk",
    category: "Karya & Kolaborasi",
    location: "Studio Kolaborasi",
    dateLabel: "Proyek Portofolio",
    orientation: "landscape",
    caption:
      "Diskusi penyelarasan komponen desain antarmuka dan metrik produk sebelum tahap pengembangan aplikasi.",
    image: "/src/assets/images/article_digital_career_1797174618383.jpg",
    alt: "Dua praktisi mendiskusikan design system dan visualisasi data di tablet",
  },
  {
    id: "gal-workstation-belajar",
    title: "Ruang Kerja Praktik Pengembangan Web",
    category: "Kelas Tatap Muka",
    location: "Sukabumi",
    dateLabel: "Lingkungan Belajar",
    orientation: "landscape",
    caption:
      "Lingkungan belajar yang tenang dan terfokus untuk pengerjaan modul pemrograman, wireframe, dan proyek akhir.",
    image: "/src/assets/images/course_fullstack_dev_1797174618051.jpg",
    alt: "Meja kerja belajar coding yang rapi dengan laptop menampilkan editor kode dan wireframe",
  },
];
