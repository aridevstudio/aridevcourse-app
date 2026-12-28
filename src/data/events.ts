import type { EventItem } from "../types/event";
import {
  LPK_KEN_TRAINING_PHOTO,
  PERSONAL_BRANDING_SEMINAR_PHOTO,
  SEMINAR_UIUX_PHOTOS,
  WEBINAR_CAREER_GROWTH_PHOTO,
} from "./gallery";

export const EVENTS: EventItem[] = [
  {
    id: "evt-seminar-nasional-uiux-2025",
    title:
      "Seminar Nasional Hybrid UI/UX Desain: Ingin Terjun ke Dunia Digital Tapi Tidak Bisa Coding? UI/UX Solusinya with Figma",
    slug: "seminar-nasional-ui-ux-desain-figma",
    category: "Seminar Nasional",
    description:
      "Seminar nasional kolaborasi KBM UT Cendekia Sukabumi, ARIDEV STUDIO (Co-Organizer), dan codingin yang mengupas fundamental UI/UX Design serta praktik perancangan antarmuka dengan Figma.",
    longDescription:
      "Kegiatan Seminar Nasional Hybrid yang dilaksanakan bersama KBM UT Cendekia Sukabumi sebagai Organizer, ARIDEV STUDIO sebagai Co-Organizer, dan codingin sebagai Community Partner di aula Sentra Layanan Universitas Terbuka (SALUT) Cendekia Sukabumi. Sesi ini memandu pelajar, mahasiswa, dan talenta muda memahami perbedaan UX dan UI serta langkah praktis merancang produk digital menggunakan Figma tanpa harus menguasai coding sejak awal.",
    poster: "/assets/aistudio/20251019_114258_cfd070b9.jpg",
    eventDate: "2025-10-19",
    startTime: "09:00",
    endTime: "12:00",
    location: "SALUT Universitas Terbuka Cendekia Sukabumi & Online (Hybrid)",
    format: "Hybrid",
    registrationUrl: undefined,
    meetingUrl: undefined,
    requirements: [
      "Terbuka untuk mahasiswa Universitas Terbuka, pelajar, komunitas, dan peserta umum secara luring maupun daring.",
      "Membawa laptop atau perangkat catatan untuk mengikuti demonstrasi alur desain antarmuka di Figma.",
    ],
    agenda: [
      {
        time: "09:00 – 09:30",
        topic: "Pembukaan & Sambutan Penyelenggara",
        description:
          "Sambutan dari KBM UT Cendekia Sukabumi, SALUT Cendekia Sukabumi, dan tim ARIDEV STUDIO selaku Co-Organizer.",
      },
      {
        time: "09:30 – 10:45",
        topic: "Pengenalan Fundamental UI/UX & Praktik Figma",
        description:
          "Pemaparan materi oleh Azra Hudaya mengenai konsep dasar UX vs UI serta alur kerja desain produk digital dengan Figma.",
      },
      {
        time: "10:45 – 11:45",
        topic: "Diskusi Interaktif, Apresiasi & Dokumentasi Bersama",
        description:
          "Sesi tanya jawab bersama peserta hybrid, penyerahan apresiasi Brand Creative UI/UX Design, dan foto bersama kolaborator.",
      },
    ],
    status: "completed",
    speaker: "Azra Hudaya",
    collaborators:
      "Organizer: KBM UT Cendekia Sukabumi · Co-Organizer: ARIDEV STUDIO · Community Partner: codingin",
    galleryPhotos: SEMINAR_UIUX_PHOTOS.map((item) => ({
      src: item.image,
      webSrc: item.webSrc,
      alt: item.alt,
      caption: item.caption,
      orientation: item.orientation,
    })),
    isPublished: true,
    isSampleEvent: false,
    seo: {
      title: "Portofolio Seminar Nasional Hybrid UI/UX Desain with Figma",
      description:
        "Dokumentasi portofolio Seminar Nasional Hybrid UI/UX Desain bersama KBM UT Cendekia Sukabumi, ARIDEV STUDIO, dan codingin di SALUT Cendekia Sukabumi.",
    },
  },
  {
    id: "evt-webinar-bsb6-career-growth-2026",
    title: "Career Growth in Digital Industry: Dari Freelancer ke Founder",
    slug: "webinar-career-growth-freelancer-ke-founder",
    category: "Webinar · Belajar Sambil Beramal Season 6",
    description:
      "Sesi Webinar Belajar Sambil Beramal Season 6 bersama GDG Bandung, Binary Nusantara, BandungDev, dan MXperience Club yang membahas perjalanan membangun karier dari freelancer hingga menjadi founder.",
    longDescription:
      "Webinar daring dalam rangkaian Belajar Sambil Beramal Season 6 ('Level Up Your Skill, Scale Up Your Charity') yang menghadirkan Aji Ramdani, Founder PT ARIDEV STUDIO CREATIVE, untuk berbagi pengalaman menavigasi pertumbuhan karier di industri digital dari pekerja lepas hingga membangun tim dan studio edukasi.",
    poster: WEBINAR_CAREER_GROWTH_PHOTO.image,
    posterFit: "contain",
    eventDate: "2026-02-23",
    startTime: "14:45",
    endTime: "16:00",
    location: "Online Webinar (GDG Bandung · Binary Nusantara · BandungDev · MXperience Club)",
    format: "Online",
    registrationUrl: undefined,
    meetingUrl: undefined,
    requirements: [
      "Terbuka untuk talenta digital, freelancer, mahasiswa, dan penggiat industri kreatif.",
    ],
    agenda: [
      {
        time: "14:45 – 15:00",
        topic: "Pembukaan Belajar Sambil Beramal Season 6",
        description:
          "Pengantar program kolaborasi komunitas teknologi Bandung dan mitra pendukung.",
      },
      {
        time: "15:00 – 15:40",
        topic: "Materi Inti: Dari Freelancer ke Founder",
        description:
          "Pengalaman membangun kredibilitas proyek, manajemen klien, hingga merintis PT ARIDEV STUDIO CREATIVE.",
      },
      {
        time: "15:40 – 16:00",
        topic: "Diskusi & Tanya Jawab Interaktif",
        description:
          "Sesi tanya jawab peserta seputar transisi karier dan peluang industri digital.",
      },
    ],
    status: "completed",
    speaker: "Aji Ramdani (Founder PT ARIDEV STUDIO CREATIVE)",
    collaborators:
      "Organized By: Google Developer Group Bandung, Binary Nusantara, BandungDev, MXperience Club · Supported By: Logitech & Nawaetu",
    isPublished: true,
    isSampleEvent: false,
    seo: {
      title: "Portofolio Webinar Career Growth: Dari Freelancer ke Founder",
      description:
        "Dokumentasi partisipasi Aji Ramdani sebagai pembicara Webinar Belajar Sambil Beramal Season 6 bersama GDG Bandung, Binary Nusantara, BandungDev, dan MXperience Club.",
    },
  },
  {
    id: "evt-pelatihan-uiux-lpk-ken-2025",
    title: "Pelatihan UI/UX Desain bersama LPK KEN (Kolaborasi Edukasi Nusantara)",
    slug: "pelatihan-ui-ux-desain-lpk-ken",
    category: "Pelatihan · Instruktur Tamu",
    description:
      "Mentor Aji Ramdani diundang sebagai instruktur pelatihan UI/UX Desain di LPK KEN (PPKD Jakarta Barat) untuk membimbing peserta menyusun Low-Fidelity Wireframes dan praktik antarmuka di Figma.",
    longDescription:
      "Pelatihan tatap muka di laboratorium komputer PPKD Jakarta Barat yang diselenggarakan oleh LPK Kolaborasi Edukasi Nusantara (LPK KEN). Mentor Aji Ramdani diundang mengisi materi UI/UX Desain dengan fokus pada perancangan struktur antarmuka, hierarki informasi, alur pengguna, serta praktik pembuatan Low-Fidelity Wireframes dan pengenalan plugin Figma secara langsung bersama peserta.",
    poster: LPK_KEN_TRAINING_PHOTO.image,
    posterWebSrc: LPK_KEN_TRAINING_PHOTO.webSrc,
    posterPosition: LPK_KEN_TRAINING_PHOTO.objectPosition,
    eventDate: "2025-11-17",
    location: "LPK KEN · PPKD Jakarta Barat",
    format: "Offline",
    registrationUrl: undefined,
    meetingUrl: undefined,
    requirements: [
      "Peserta program pelatihan LPK Kolaborasi Edukasi Nusantara (LPK KEN).",
      "Menggunakan perangkat komputer laboratorium untuk sesi praktik perancangan Figma.",
    ],
    agenda: [
      {
        time: "Sesi Materi",
        topic: "Pengenalan Low-Fidelity Wireframes & Hierarki Informasi",
        description:
          "Memahami peran model rangka ketelitian rendah untuk menyusun struktur, hierarki informasi, dan alur pengguna sebelum tahap visual.",
      },
      {
        time: "Praktik Langsung",
        topic: "Eksplorasi Figma & Pendampingan Wireframing",
        description:
          "Peserta mempraktikkan pembuatan wireframe antarmuka dan pemanfaatan plugin Figma secara terpandu di komputer masing-masing.",
      },
    ],
    status: "completed",
    speaker: "Aji Ramdani (Mentor & Founder PT ARIDEV STUDIO CREATIVE)",
    collaborators:
      "Penyelenggara: LPK Kolaborasi Edukasi Nusantara (LPK KEN) · Lokasi: PPKD Jakarta Barat",
    isPublished: true,
    isSampleEvent: false,
    seo: {
      title: "Portofolio Pelatihan UI/UX Desain di LPK KEN PPKD Jakarta Barat",
      description:
        "Dokumentasi mentor Aji Ramdani diundang oleh LPK Kolaborasi Edukasi Nusantara (LPK KEN) di PPKD Jakarta Barat untuk mengisi pelatihan UI/UX Desain.",
    },
  },
  {
    id: "evt-seminar-personal-branding-family-gathering",
    title:
      "Seminar Family Gathering: Keputusan & Tanggung Jawab dalam Membangun Personal Branding",
    slug: "seminar-personal-branding-family-gathering",
    category: "Seminar · Pemateri Eksternal",
    description:
      "Sesi pemaparan materi bersama Aji Ramdani pada agenda Restex Family Gathering mengenai peran keputusan sadar dan tanggung jawab profesional dalam membangun personal branding.",
    longDescription:
      "Kegiatan Seminar Family Gathering bersama Restex yang menghadirkan Aji Ramdani (Founder ARIDEV STUDIO CREATIVE) sebagai pemateri utama dengan topik Keputusan & Tanggung Jawab dalam Membangun Personal Branding. Sesi ini membahas bagaimana konsistensi karya, kejelasan nilai diri, serta etika komunikasi membentuk reputasi profesional di era digital.",
    poster: PERSONAL_BRANDING_SEMINAR_PHOTO.image,
    eventDate: "Dokumentasi Seminar · Restex Family Gathering",
    location: "Tatap Muka · Seminar Family Gathering",
    format: "Offline",
    registrationUrl: undefined,
    meetingUrl: undefined,
    requirements: [
      "Peserta kegiatan Seminar Family Gathering Restex.",
    ],
    agenda: [
      {
        time: "Sesi 01",
        topic: "Keputusan Sadar dalam Membangun Personal Branding",
        description:
          "Menentukan nilai utama, posisi keahlian, dan arah pengembangan reputasi diri.",
      },
      {
        time: "Sesi 02",
        topic: "Tanggung Jawab & Konsistensi Berkarya",
        description:
          "Menjaga kualitas portofolio, etika kerja, dan dampak kolaborasi jangka panjang.",
      },
      {
        time: "Penutup",
        topic: "Penyerahan Sertifikat Pemateri & Foto Bersama",
        description:
          "Apresiasi sertifikat kepada pemateri dan dokumentasi bersama seluruh peserta.",
      },
    ],
    status: "completed",
    speaker: "Aji Ramdani (Founder PT ARIDEV STUDIO CREATIVE)",
    collaborators: "Restex Family Gathering · ARIDEV STUDIO CREATIVE",
    isPublished: true,
    isSampleEvent: false,
    seo: {
      title:
        "Portofolio Pemateri: Keputusan & Tanggung Jawab dalam Membangun Personal Branding",
      description:
        "Dokumentasi keikutsertaan Aji Ramdani sebagai pemateri Seminar Family Gathering bertema Keputusan & Tanggung Jawab dalam Membangun Personal Branding.",
    },
  },
  {
    id: "evt-seminar-teknologi-digital",
    title: "Seminar Teknologi Digital: Membangun Karier & Kompetensi di Era Web Modern",
    slug: "seminar-teknologi-digital",
    category: "Seminar Teknologi",
    description:
      "Membahas peta keterampilan digital yang paling relevan saat ini, langkah memulai portofolio dari nol, serta peluang belajar untuk pelajar dan profesional di Sukabumi.",
    longDescription:
      "Seminar terbuka bagi pelajar, mahasiswa, pencari kerja, dan pelaku usaha yang ingin memahami arah perkembangan industri digital serta cara mempersiapkan kompetensi Hard Skills dan Soft Skills secara seimbang.",
    poster: "/src/assets/images/event_tech_seminar_1797174616162.jpg",
    eventDate: "2027-02-20",
    startTime: "09:00",
    endTime: "12:00",
    location: "Sukabumi (Lokasi aula akan diumumkan setelah konfirmasi tempat) & Live Streaming",
    format: "Hybrid",
    registrationDeadline: "2027-02-18",
    registrationUrl: undefined, // Belum dikonfigurasi — tidak menampilkan tautan fiktif
    meetingUrl: undefined,
    requirements: [
      "Terbuka untuk pelajar SMA/SMK, mahasiswa, profesional, dan masyarakat umum.",
      "Peserta sesi daring disarankan menggunakan koneksi internet stabil.",
      "Membawa catatan atau perangkat pribadi untuk sesi diskusi interaktif.",
    ],
    agenda: [
      {
        time: "09:00 – 09:30",
        topic: "Registrasi Peserta & Pengantar Acara",
        description: "Pembukaan dan perkenalan ekosistem pembelajaran ARIDEV STUDIO CREATIVE.",
      },
      {
        time: "09:30 – 10:30",
        topic: "Peta Keterampilan Digital & Kebutuhan Industri",
        description:
          "Pemahaman alur kerja pengembangan web, desain produk digital, serta peran data dan AI.",
      },
      {
        time: "10:30 – 11:20",
        topic: "Menyusun Langkah Belajar & Portofolio Awal",
        description:
          "Strategi belajar konsisten bagi pemula tanpa latar belakang IT maupun mahasiswa.",
      },
      {
        time: "11:20 – 12:00",
        topic: "Sesi Tanya Jawab & Konsultasi Program",
        description: "Diskusi terbuka bersama audiens mengenai pemilihan jalur belajar.",
      },
    ],
    status: "open",
    speaker: undefined, // Menunggu konfirmasi pembicara resmi
    isPublished: true,
    isSampleEvent: true,
    seo: {
      title: "Seminar Teknologi Digital di Sukabumi & Hybrid",
      description:
        "Ikuti seminar teknologi digital untuk memahami peta karier IT, web development, dan persiapan portofolio bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "evt-workshop-web-pemula",
    title: "Workshop Praktis: Membuat Landing Page Responsif Pertama dengan HTML & Tailwind",
    slug: "workshop-landing-page-responsif",
    category: "Workshop",
    description:
      "Sesi praktik langsung selama setengah hari untuk membangun satu halaman web profil profesional yang rapi di desktop maupun ponsel.",
    longDescription:
      "Workshop tatap muka dan daring terbatas yang membimbing peserta menulis struktur HTML semantik serta menerapkan utility styling modern tanpa harus menghafal ratusan aturan rumit.",
    poster: "",
    eventDate: "2027-03-06",
    startTime: "13:00",
    endTime: "16:30",
    location: "Online Interaktif (Tautan pertemuan dibagikan kepada peserta terdaftar)",
    format: "Online",
    registrationDeadline: "2027-03-04",
    registrationUrl: undefined,
    meetingUrl: undefined,
    requirements: [
      "Membawa atau menggunakan laptop dengan browser dan editor teks kode terpasang.",
      "Cocok bagi pemula yang ingin mencoba pengalaman praktik coding secara langsung.",
    ],
    agenda: [
      {
        time: "13:00 – 13:45",
        topic: "Struktur Semantik & Tata Letak Halaman",
        description: "Menyiapkan kerangka bagian header, hero, layanan, dan footer.",
      },
      {
        time: "13:45 – 15:15",
        topic: "Styling Responsif & Tipografi",
        description: "Mengatur spasi, grid responsif, dan keterbacaan pada layar seluler.",
      },
      {
        time: "15:15 – 16:30",
        topic: "Penyempurnaan & Tinjauan Hasil Karya",
        description: "Evaluasi proyek mini peserta serta langkah lanjutan belajar web development.",
      },
    ],
    status: "upcoming",
    speaker: undefined,
    isPublished: true,
    isSampleEvent: true,
    seo: {
      title: "Workshop Membuat Landing Page Responsif",
      description:
        "Workshop praktik membangun landing page responsif dari nol bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  {
    id: "evt-webinar-soft-skills-karier",
    title: "Webinar Persiapan Karier: Komunikasi Efektif & Menyusun Portofolio Digital",
    slug: "webinar-komunikasi-efektif-portofolio",
    category: "Webinar",
    description:
      "Menggabungkan kemampuan komunikasi profesional dengan penyajian portofolio karya agar lebih siap menghadapi proses rekrutmen maupun proyek klien.",
    longDescription:
      "Banyak kandidat memiliki keterampilan teknis yang baik, namun kesulitan menjelaskan nilai karyanya secara ringkas. Webinar ini mengulas cara menyusun dokumentasi portofolio dan menyampaikannya secara jelas.",
    poster: "",
    eventDate: "2027-01-30",
    startTime: "19:30",
    endTime: "21:00",
    location: "Online Webinar",
    format: "Online",
    registrationDeadline: "2027-01-29",
    registrationUrl: undefined,
    meetingUrl: undefined,
    requirements: [
      "Terbuka bagi mahasiswa tingkat akhir, pencari kerja, maupun pekerja lepas.",
    ],
    agenda: [
      {
        time: "19:30 – 20:15",
        topic: "Anatomi Portofolio yang Mudah Dipahami Perekrut",
        description: "Cara menulis konteks masalah, proses pengerjaan, dan hasil proyek.",
      },
      {
        time: "20:15 – 21:00",
        topic: "Komunikasi Saat Wawancara & Tanya Jawab",
        description: "Menjelaskan proyek teknis dengan bahasa yang ringkas dan terstruktur.",
      },
    ],
    status: "closed",
    speaker: undefined,
    isPublished: true,
    isSampleEvent: true,
    seo: {
      title: "Webinar Komunikasi Efektif & Portofolio Digital",
      description:
        "Webinar persiapan karier membahas komunikasi profesional dan penyusunan portofolio proyek digital.",
    },
  },
  {
    id: "evt-bootcamp-pengenalan-python",
    title: "Kelas Pengenalan: Dasar Logika Pemrograman dengan Python untuk Siswa & Mahasiswa",
    slug: "kelas-pengenalan-dasar-python",
    category: "Bootcamp Mini",
    description:
      "Kegiatan pengenalan dasar logika pemrograman bagi pelajar dan mahasiswa di Sukabumi yang baru pertama kali menyentuh baris kode.",
    longDescription:
      "Sesi pengenalan interaktif yang telah terlaksana untuk membiasakan peserta dengan pola pikir algoritmik melalui studi kasus sederhana sehari-hari.",
    poster: "",
    eventDate: "2026-11-14",
    startTime: "09:00",
    endTime: "15:00",
    location: "Sukabumi (Kegiatan Tatap Muka)",
    format: "Offline",
    requirements: [
      "Pelajar SMA/SMK atau mahasiswa awal.",
    ],
    agenda: [
      {
        time: "09:00 – 12:00",
        topic: "Logika Algoritma & Dasar Python",
        description: "Pengenalan variabel, input-output, dan alur keputusan program.",
      },
      {
        time: "13:00 – 15:00",
        topic: "Latihan Studi Kasus Terpandu",
        description: "Menyusun program kalkulator sederhana dan pengolahan daftar data.",
      },
    ],
    status: "completed",
    speaker: undefined,
    isPublished: true,
    isSampleEvent: true,
    seo: {
      title: "Arsip Kegiatan: Kelas Pengenalan Dasar Python",
      description:
        "Dokumentasi kegiatan pengenalan dasar pemrograman Python bersama ARIDEV STUDIO CREATIVE.",
    },
  },
  // Unpublished draft event
  {
    id: "evt-draft-internal",
    title: "Draft Agenda Internal (Belum Dipublikasikan)",
    slug: "draft-agenda-internal",
    category: "Seminar",
    description: "Belum dipublikasikan.",
    longDescription: "Belum dipublikasikan.",
    poster: "",
    eventDate: "2027-05-01",
    startTime: "10:00",
    endTime: "12:00",
    location: "Online",
    format: "Online",
    requirements: [],
    agenda: [],
    status: "upcoming",
    isPublished: false,
    isSampleEvent: true,
    seo: {
      title: "Draft Event",
      description: "Draft internal.",
    },
  },
];

export const PUBLISHED_EVENTS = EVENTS.filter((evt) => evt.isPublished);

export function getPublishedEventBySlug(slug: string): EventItem | undefined {
  return PUBLISHED_EVENTS.find((evt) => evt.slug === slug);
}
