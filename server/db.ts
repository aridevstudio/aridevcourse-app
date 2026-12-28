import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { COURSES } from "../src/data/courses";
import { EVENTS } from "../src/data/events";
import { GALLERY_ITEMS } from "../src/data/gallery";
import { INSTRUCTORS } from "../src/data/instructors";
import { SITE_CONFIG } from "../src/lib/constants";

const DATA_DIR = path.resolve(process.cwd(), "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

export const DB_PATH = path.join(DATA_DIR, "aridev.sqlite");
export const db = new DatabaseSync(DB_PATH);

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

const INITIAL_FAQS = [
  {
    id: "faq-pemula",
    question:
      "Apakah kursus di ARIDEV STUDIO CREATIVE cocok untuk pemula tanpa latar belakang IT?",
    answer:
      "Ya. Sebagian besar program seperti Full-Stack Web Development, Python Programming, UI/UX Design, dan Digital Marketing disusun bertahap dari konsep dasar hingga praktik proyek nyata, sehingga ramah bagi pelajar, mahasiswa non-IT, maupun profesional yang ingin beralih karier.",
    sortOrder: 1,
  },
  {
    id: "faq-format-belajar",
    question:
      "Apa saja format belajar yang tersedia (online, offline, atau hybrid)?",
    answer:
      "Kami menyediakan kelas Online interaktif yang dapat diikuti dari seluruh Indonesia, kelas Offline tatap muka di wilayah Sukabumi dan sekitarnya, serta format Hybrid untuk program atau kegiatan tertentu sesuai kesepakatan jadwal.",
    sortOrder: 2,
  },
  {
    id: "faq-lokasi",
    question:
      "Di mana lokasi layanan tatap muka dan apakah melayani peserta di luar Sukabumi?",
    answer:
      "PT ARIDEV STUDIO CREATIVE berbasis di Sukabumi, Jawa Barat untuk kegiatan tatap muka, workshop, dan pelatihan instansi lokal. Peserta maupun mitra dari luar kota tetap dapat mengikuti seluruh kelas reguler, private class, dan webinar secara daring.",
    sortOrder: 3,
  },
  {
    id: "faq-private-class",
    question: "Apakah tersedia Private Class 1-on-1 dengan jadwal fleksibel?",
    answer:
      "Tersedia. Melalui program Private Class, Anda dapat belajar secara 1-on-1 atau kelompok kecil dengan materi dan kecepatan belajar yang disesuaikan target pribadi, proyek kampus, atau kebutuhan pekerjaan bersama mentor praktisi.",
    sortOrder: 4,
  },
  {
    id: "faq-instansi",
    question:
      "Bagaimana cara kerja sama pelatihan untuk perusahaan, sekolah, kampus, atau instansi?",
    answer:
      "Tim perusahaan, UMKM, sekolah/SMK, universitas, LPK, maupun komunitas dapat mengajukan pelatihan in-house (Corporate Training), workshop, atau seminar kolaborasi. Silabus, durasi, dan studi kasus akan disesuaikan dengan kebutuhan peserta Anda.",
    sortOrder: 5,
  },
  {
    id: "faq-pendaftaran-biaya",
    question:
      "Bagaimana cara mendaftar atau mengetahui biaya terbaru setiap program?",
    answer:
      "Silakan konsultasikan program pilihan Anda melalui halaman Kontak atau langsung menghubungi WhatsApp resmi kami di +62 823-2163-2097. Tim kami akan menginformasikan jadwal terdekat, rincian silabus, dan biaya resmi sesuai format belajar yang dipilih.",
    sortOrder: 6,
  },
];

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      label TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      path_type TEXT NOT NULL,
      description TEXT NOT NULL,
      long_description TEXT NOT NULL,
      thumbnail TEXT NOT NULL DEFAULT '',
      visual_accent TEXT NOT NULL DEFAULT 'blue',
      level TEXT NOT NULL,
      level_label_id TEXT NOT NULL,
      duration TEXT NOT NULL,
      format_json TEXT NOT NULL,
      price INTEGER,
      learning_outcomes_json TEXT NOT NULL,
      skills_gained_json TEXT NOT NULL,
      curriculum_json TEXT NOT NULL,
      target_participants_json TEXT NOT NULL,
      prerequisites_json TEXT NOT NULL,
      faqs_json TEXT NOT NULL,
      instructor_id TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      is_sample_curriculum INTEGER NOT NULL DEFAULT 0,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documentation (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      date_label TEXT NOT NULL,
      caption TEXT NOT NULL,
      image TEXT NOT NULL,
      web_src TEXT,
      orientation TEXT NOT NULL DEFAULT 'landscape',
      object_position TEXT,
      alt TEXT NOT NULL,
      event_slug TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      long_description TEXT NOT NULL,
      poster TEXT NOT NULL DEFAULT '',
      poster_web_src TEXT,
      poster_fit TEXT,
      poster_position TEXT,
      event_date TEXT NOT NULL,
      start_time TEXT,
      end_time TEXT,
      location TEXT NOT NULL,
      format TEXT NOT NULL,
      registration_deadline TEXT,
      registration_url TEXT,
      meeting_url TEXT,
      requirements_json TEXT NOT NULL,
      agenda_json TEXT NOT NULL,
      status TEXT NOT NULL,
      speaker TEXT,
      collaborators TEXT,
      gallery_photos_json TEXT NOT NULL DEFAULT '[]',
      is_published INTEGER NOT NULL DEFAULT 1,
      is_sample_event INTEGER NOT NULL DEFAULT 0,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mentors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      industry_background TEXT NOT NULL,
      experience_label TEXT NOT NULL,
      photo TEXT NOT NULL,
      photo_position TEXT,
      bio TEXT NOT NULL,
      experience_highlights_json TEXT NOT NULL,
      credentials_title TEXT,
      certifications_json TEXT NOT NULL,
      specialties_json TEXT NOT NULL,
      portfolio_url TEXT,
      is_verified INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      interest TEXT NOT NULL,
      format TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'baru',
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS belajar_students (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS belajar_student_sessions (
      token_hash TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (student_id) REFERENCES belajar_students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS belajar_courses (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Vibe Coding & AI',
      level TEXT NOT NULL DEFAULT 'Pemula',
      thumbnail TEXT NOT NULL DEFAULT '',
      trailer_url TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL DEFAULT 0,
      total_duration_label TEXT NOT NULL DEFAULT '',
      tools_json TEXT NOT NULL DEFAULT '[]',
      outcomes_json TEXT NOT NULL DEFAULT '[]',
      instructor_id TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS belajar_chapters (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES belajar_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS belajar_lessons (
      id TEXT PRIMARY KEY,
      chapter_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      duration_label TEXT NOT NULL DEFAULT '08:00',
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      is_free_preview INTEGER NOT NULL DEFAULT 0,
      resources_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (chapter_id) REFERENCES belajar_chapters(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES belajar_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS belajar_enrollments (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      price_snapshot INTEGER NOT NULL DEFAULT 0,
      access_status TEXT NOT NULL DEFAULT 'menunggu_konfirmasi',
      last_lesson_id TEXT NOT NULL DEFAULT '',
      certificate_code TEXT NOT NULL DEFAULT '',
      completed_at TEXT,
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(student_id, course_id),
      FOREIGN KEY (student_id) REFERENCES belajar_students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES belajar_courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS belajar_progress (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      is_completed INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE(student_id, lesson_id),
      FOREIGN KEY (student_id) REFERENCES belajar_students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES belajar_courses(id) ON DELETE CASCADE,
      FOREIGN KEY (lesson_id) REFERENCES belajar_lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS belajar_discussions (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      author_type TEXT NOT NULL DEFAULT 'student',
      author_name TEXT NOT NULL,
      student_id TEXT,
      body TEXT NOT NULL,
      parent_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES belajar_courses(id) ON DELETE CASCADE,
      FOREIGN KEY (lesson_id) REFERENCES belajar_lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS belajar_payments (
      id TEXT PRIMARY KEY,
      invoice_code TEXT NOT NULL UNIQUE,
      enrollment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Transfer Bank',
      sender_name TEXT NOT NULL DEFAULT '',
      sender_bank TEXT NOT NULL DEFAULT '',
      transfer_date TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      proof_file TEXT NOT NULL DEFAULT '',
      proof_mime TEXT NOT NULL DEFAULT '',
      proof_original_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'menunggu_pembayaran',
      rejection_reason TEXT NOT NULL DEFAULT '',
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (enrollment_id) REFERENCES belajar_enrollments(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES belajar_students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES belajar_courses(id) ON DELETE CASCADE
    );
  `);

  migrateBelajarSchema();
  seedIfEmpty();
  seedBelajarIfEmpty();
}

function ensureColumn(table: string, column: string, definition: string): void {
  // table, column, and definition are strictly hardcoded internal literals
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function migrateBelajarSchema(): void {
  ensureColumn("belajar_students", "google_sub", "TEXT");
  ensureColumn("belajar_students", "avatar_url", "TEXT NOT NULL DEFAULT ''");
  ensureColumn("belajar_students", "auth_provider", "TEXT NOT NULL DEFAULT 'password'");
  ensureColumn("belajar_students", "is_active", "INTEGER NOT NULL DEFAULT 1");

  const existingPaymentInfo = db
    .prepare("SELECT key FROM site_settings WHERE key = ?")
    .get("belajar_payment_info");
  if (!existingPaymentInfo) {
    const defaultInfo = {
      instructions:
        "Lakukan transfer sesuai nominal tagihan ke rekening resmi PT ARIDEV STUDIO CREATIVE, lalu upload bukti transfer (JPG, PNG, WebP, atau PDF maks. 5 MB) melalui Dashboard Siswa. Admin akan memverifikasi dan mengaktifkan akses kelas Anda.",
      accounts: [],
      qrisImageUrl: "",
      whatsappConfirmNote:
        "Setelah upload bukti pembayaran, status akan otomatis berubah menjadi Menunggu Verifikasi dan dapat Anda pantau langsung di tab Riwayat Pembayaran.",
    };
    db.prepare(
      "INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)"
    ).run("belajar_payment_info", JSON.stringify(defaultInfo), new Date().toISOString());
  }
}

function getCount(table: string): number {
  // table name is always a hardcoded internal literal
  const row = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get() as {
    cnt: number;
  };
  return Number(row?.cnt ?? 0);
}

function seedIfEmpty(): void {
  const now = new Date().toISOString();

  if (getCount("mentors") === 0) {
    const insertMentor = db.prepare(`
      INSERT INTO mentors (
        id, name, role, industry_background, experience_label, photo, photo_position,
        bio, experience_highlights_json, credentials_title, certifications_json,
        specialties_json, portfolio_url, is_verified, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    INSTRUCTORS.forEach((m, idx) => {
      insertMentor.run(
        m.id,
        m.name,
        m.role,
        m.industryBackground,
        m.experienceLabel,
        m.photo,
        m.photoPosition ?? null,
        m.bio,
        JSON.stringify(m.experienceHighlights ?? []),
        m.credentialsTitle ?? null,
        JSON.stringify(m.certifications ?? []),
        JSON.stringify(m.specialties ?? []),
        m.portfolioUrl ?? null,
        m.isVerified ? 1 : 0,
        idx + 1,
        now,
        now
      );
    });
  }

  if (getCount("courses") === 0) {
    const insertCourse = db.prepare(`
      INSERT INTO courses (
        id, slug, title, category, category_slug, path_type, description, long_description,
        thumbnail, visual_accent, level, level_label_id, duration, format_json, price,
        learning_outcomes_json, skills_gained_json, curriculum_json, target_participants_json,
        prerequisites_json, faqs_json, instructor_id, is_featured, is_published,
        is_sample_curriculum, seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of COURSES) {
      insertCourse.run(
        c.id,
        c.slug,
        c.title,
        c.category,
        c.categorySlug,
        c.pathType,
        c.description,
        c.longDescription,
        c.thumbnail ?? "",
        c.visualAccent ?? "blue",
        c.level,
        c.levelLabelId,
        c.duration,
        JSON.stringify(c.format),
        typeof c.price === "number" ? c.price : null,
        JSON.stringify(c.learningOutcomes),
        JSON.stringify(c.skillsGained),
        JSON.stringify(c.curriculum),
        JSON.stringify(c.targetParticipants),
        JSON.stringify(c.prerequisites),
        JSON.stringify(c.faqs),
        c.instructorId ?? null,
        c.isFeatured ? 1 : 0,
        c.isPublished ? 1 : 0,
        c.isSampleCurriculum ? 1 : 0,
        c.seo.title,
        c.seo.description,
        now,
        now
      );
    }
  }

  if (getCount("documentation") === 0) {
    const insertDoc = db.prepare(`
      INSERT INTO documentation (
        id, title, category, location, date_label, caption, image, web_src,
        orientation, object_position, alt, event_slug, is_featured, sort_order,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    GALLERY_ITEMS.forEach((g, idx) => {
      insertDoc.run(
        g.id,
        g.title,
        g.category,
        g.location,
        g.dateLabel,
        g.caption,
        g.image,
        g.webSrc ?? null,
        g.orientation ?? "landscape",
        g.objectPosition ?? null,
        g.alt,
        null,
        idx < 4 ? 1 : 0,
        idx + 1,
        now,
        now
      );
    });
  }

  if (getCount("events") === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO events (
        id, slug, title, category, description, long_description, poster, poster_web_src,
        poster_fit, poster_position, event_date, start_time, end_time, location, format,
        registration_deadline, registration_url, meeting_url, requirements_json, agenda_json,
        status, speaker, collaborators, gallery_photos_json, is_published, is_sample_event,
        seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const e of EVENTS) {
      insertEvent.run(
        e.id,
        e.slug,
        e.title,
        e.category,
        e.description,
        e.longDescription,
        e.poster ?? "",
        e.posterWebSrc ?? null,
        e.posterFit ?? null,
        e.posterPosition ?? null,
        e.eventDate,
        e.startTime ?? null,
        e.endTime ?? null,
        e.location,
        e.format,
        e.registrationDeadline ?? null,
        e.registrationUrl ?? null,
        e.meetingUrl ?? null,
        JSON.stringify(e.requirements ?? []),
        JSON.stringify(e.agenda ?? []),
        e.status,
        e.speaker ?? null,
        e.collaborators ?? null,
        JSON.stringify(e.galleryPhotos ?? []),
        e.isPublished ? 1 : 0,
        e.isSampleEvent ? 1 : 0,
        e.seo.title,
        e.seo.description,
        now,
        now
      );
    }
  }

  if (getCount("faqs") === 0) {
    const insertFaq = db.prepare(`
      INSERT INTO faqs (id, question, answer, sort_order, is_published, created_at, updated_at)
      VALUES (?, ?, ?, ?, 1, ?, ?)
    `);
    for (const f of INITIAL_FAQS) {
      insertFaq.run(f.id, f.question, f.answer, f.sortOrder, now, now);
    }
  }

  if (getCount("site_settings") === 0) {
    const settings = {
      brandName: SITE_CONFIG.brandName,
      legalName: SITE_CONFIG.legalName,
      foundedYear: SITE_CONFIG.foundedYear,
      websiteUrl: SITE_CONFIG.websiteUrl,
      tagline: SITE_CONFIG.tagline,
      regionFocus: SITE_CONFIG.regionFocus,
      whatsappNumber: SITE_CONFIG.whatsappNumber ?? "",
      whatsappDisplay: SITE_CONFIG.whatsappDisplay,
      contactEmail: SITE_CONFIG.contactEmail ?? "",
      officialAddress: SITE_CONFIG.officialAddress,
      operatingHours: SITE_CONFIG.operatingHours,
      instagram: SITE_CONFIG.socialLinks.instagram ?? "",
      linkedin: SITE_CONFIG.socialLinks.linkedin ?? "",
      youtube: SITE_CONFIG.socialLinks.youtube ?? "",
      github: SITE_CONFIG.socialLinks.github ?? "",
    };
    db.prepare(
      `INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)`
    ).run("company_profile", JSON.stringify(settings), now);
  }
}

function seedBelajarIfEmpty(): void {
  if (getCount("belajar_courses") > 0) return;
  const now = new Date().toISOString();

  const firstMentor = db
    .prepare("SELECT id FROM mentors ORDER BY sort_order ASC LIMIT 1")
    .get() as { id: string } | undefined;
  const defaultMentorId = firstMentor?.id ?? null;

  const insertCourse = db.prepare(`
    INSERT INTO belajar_courses (
      id, slug, title, subtitle, description, category, level, thumbnail,
      trailer_url, price, total_duration_label, tools_json, outcomes_json,
      instructor_id, is_featured, is_published, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);

  const insertChapter = db.prepare(`
    INSERT INTO belajar_chapters (id, course_id, title, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertLesson = db.prepare(`
    INSERT INTO belajar_lessons (
      id, chapter_id, course_id, title, summary, video_url, duration_label,
      duration_seconds, is_free_preview, resources_json, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, '', ?, 0, ?, ?, ?, ?, ?)
  `);

  // 1. Featured FREE course: Vibe Coding
  insertCourse.run(
    "bcrs-vibe-coding",
    "vibe-coding",
    "Vibe Coding: Bangun Aplikasi Web Modern dengan AI",
    "Kelas video mandiri gratis untuk mempelajari alur kerja prompt engineering, arsitektur produk, hingga deploy website siap pakai bersama AI.",
    "Di kelas ini Anda belajar cara mengubah ide menjadi aplikasi web fungsional secara terstruktur dengan bantuan AI. Mulai dari menyusun product brief, merancang struktur data dan antarmuka responsif, melakukan debugging cepat, hingga merilis proyek ke domain produksi.",
    "Vibe Coding & AI",
    "Pemula",
    "/assets/belajar/vibe-coding.jpg",
    0,
    "2 Jam 45 Menit",
    JSON.stringify(["VS Code", "React + Tailwind", "AI Coding Assistant", "GitHub", "SQLite"]),
    JSON.stringify([
      "Menyusun brief produk dan spesifikasi fitur yang jelas untuk AI",
      "Membangun halaman landing dan dashboard responsif dengan cepat",
      "Menghubungkan antarmuka ke API dan basis data secara aman",
      "Memahami cara audit error, refactoring, dan merilis aplikasi",
    ]),
    defaultMentorId,
    1,
    1,
    now,
    now
  );

  const vcChapters = [
    {
      id: "bch-vc-1",
      title: "Bab 1: Fondasi & Mindset Vibe Coding",
      lessons: [
        {
          id: "bls-vc-1",
          title: "Pengenalan Vibe Coding & Alur Kerja Modern",
          summary: "Memahami peran manusia sebagai arsitek produk dan AI sebagai akselerator implementasi kode agar hasil tetap rapi dan terkendali.",
          duration: "11:20",
          preview: 1,
          resources: [{ title: "Checklist Alur Proyek ARIDEV", url: "https://www.aridevstudio.com/articles" }],
        },
        {
          id: "bls-vc-2",
          title: "Menulis Brief Fitur & Struktur Halaman yang Jelas",
          summary: "Teknik memecah ide besar menjadi target halaman, komponen utama, dan skema data sederhana sebelum mulai menulis prompt.",
          duration: "14:05",
          preview: 1,
          resources: [],
        },
        {
          id: "bls-vc-3",
          title: "Menyiapkan Workspace Proyek Lokal",
          summary: "Instalasi editor, struktur folder React + TypeScript + Tailwind CSS, serta konfigurasi kontrol versi menggunakan Git.",
          duration: "16:30",
          preview: 1,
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
          summary: "Cara menjaga konsistensi tipografi, hierarki visual, dan spasi agar tampilan bersih di layar desktop maupun ponsel.",
          duration: "21:15",
          preview: 0,
          resources: [],
        },
        {
          id: "bls-vc-5",
          title: "Membuat Komponen Interaktif, Filter & Form",
          summary: "Mengelola state React dengan rapi, menambahkan pencarian real-time, serta validasi formulir yang ramah pengguna.",
          duration: "24:40",
          preview: 0,
          resources: [],
        },
        {
          id: "bls-vc-6",
          title: "Integrasi Backend API & Basis Data",
          summary: "Menyimpan data pengguna secara persisten ke database dan memastikan alur input tetap aman dari kesalahan.",
          duration: "28:10",
          preview: 0,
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
          summary: "Strategi membaca pesan error TypeScript/build, memperbaiki bug tanpa merusak fitur lain, dan merapikan komponen.",
          duration: "18:50",
          preview: 0,
          resources: [],
        },
        {
          id: "bls-vc-8",
          title: "Dasar Keamanan Aplikasi Web",
          summary: "Pemeriksaan penting sebelum rilis: sanitasi input, perlindungan sesi, dan mencegah kebocoran data sensitif.",
          duration: "15:40",
          preview: 0,
          resources: [],
        },
        {
          id: "bls-vc-9",
          title: "Build Produksi & Publikasi ke Domain",
          summary: "Menyiapkan perintah build, memeriksa optimasi SEO dasar, lalu mempublikasikan proyek agar siap masuk portofolio.",
          duration: "14:30",
          preview: 0,
          resources: [],
        },
      ],
    },
  ];

  vcChapters.forEach((ch, ci) => {
    insertChapter.run(ch.id, "bcrs-vibe-coding", ch.title, ci + 1, now, now);
    ch.lessons.forEach((l, li) => {
      insertLesson.run(
        l.id,
        ch.id,
        "bcrs-vibe-coding",
        l.title,
        l.summary,
        l.duration,
        l.preview,
        JSON.stringify(l.resources),
        li + 1,
        now,
        now
      );
    });
  });

  // 2. Full-Stack React + Express + SQLite
  insertCourse.run(
    "bcrs-fullstack-web",
    "fullstack-react-express-sqlite",
    "Full-Stack Web Modern: React, Express & SQLite",
    "Bangun aplikasi web dinamis lengkap dengan autentikasi, REST API, dashboard admin, dan penyimpanan database lokal yang cepat.",
    "Kelas proyek komprehensif untuk menguasai arsitektur full-stack dari frontend React hingga API Express dan database SQLite. Cocok bagi mahasiswa maupun developer pemula yang ingin memiliki portofolio web dinamis nyata.",
    "Full-Stack Web",
    "Menengah",
    "/assets/belajar/fullstack-web.jpg",
    249000,
    "4 Jam 10 Menit",
    JSON.stringify(["React 19", "TypeScript", "Express.js", "SQLite", "Tailwind CSS"]),
    JSON.stringify([
      "Merancang skema database relasional SQLite yang rapi",
      "Membuat REST API CRUD aman dengan validasi input",
      "Membangun sistem login admin dan perlindungan rute privat",
      "Menyambungkan frontend React ke backend secara real-time",
    ]),
    defaultMentorId,
    0,
    2,
    now,
    now
  );

  const fsChapters = [
    {
      id: "bch-fs-1",
      title: "Bab 1: Arsitektur & Setup Backend",
      lessons: [
        { id: "bls-fs-1", title: "Gambaran Proyek & Arsitektur Folder", summary: "Memetakan alur request dari browser React menuju server Express dan SQLite.", duration: "12:15", preview: 1 },
        { id: "bls-fs-2", title: "Konfigurasi Express + TypeScript", summary: "Menjalankan server development terpadu bersama Vite middleware.", duration: "19:30", preview: 1 },
        { id: "bls-fs-3", title: "Merancang Tabel SQLite & Seeding Data", summary: "Membuat tabel idempoten dengan foreign key dan data awal otomatis.", duration: "26:45", preview: 0 },
      ],
    },
    {
      id: "bch-fs-2",
      title: "Bab 2: Autentikasi & CRUD Lengkap",
      lessons: [
        { id: "bls-fs-4", title: "Password Hashing & Sesi Bearer Token", summary: "Implementasi autentikasi aman tanpa menyimpan password teks biasa.", duration: "31:10", preview: 0 },
        { id: "bls-fs-5", title: "Endpoint CRUD dengan Validasi Ketat", summary: "Menulis query terparameterisasi dan respons error bahasa Indonesia yang jelas.", duration: "27:20", preview: 0 },
        { id: "bls-fs-6", title: "Dashboard Admin & Integrasi State", summary: "Menghubungkan form create/update/delete React ke endpoint server.", duration: "34:00", preview: 0 },
      ],
    },
  ];

  fsChapters.forEach((ch, ci) => {
    insertChapter.run(ch.id, "bcrs-fullstack-web", ch.title, ci + 1, now, now);
    ch.lessons.forEach((l, li) => {
      insertLesson.run(l.id, ch.id, "bcrs-fullstack-web", l.title, l.summary, l.duration, l.preview, "[]", li + 1, now, now);
    });
  });

  // 3. UI/UX Design System in Figma
  insertCourse.run(
    "bcrs-uiux-figma",
    "ui-ux-design-system-figma",
    "UI/UX Design System & Prototyping di Figma",
    "Pelajari cara menyusun wireframe, komponen reusable, Auto Layout, hingga prototipe interaktif standar tim produk digital.",
    "Kelas video terstruktur bagi pemula dan desainer junior yang ingin meningkatkan kerapian desain antarmuka, membangun library komponen Figma yang konsisten, dan menyiapkan studi kasus portofolio UX.",
    "UI/UX Design",
    "Pemula",
    "/assets/belajar/uiux-figma.jpg",
    199000,
    "3 Jam 15 Menit",
    JSON.stringify(["Figma", "Auto Layout", "Design Tokens", "Prototyping"]),
    JSON.stringify([
      "Menyusun user flow dan wireframe dari kebutuhan produk",
      "Membuat komponen tombol, kartu, dan input berbasis varian",
      "Mengatur skala warna, tipografi, dan grid responsif",
      "Merangkai prototipe interaktif untuk pengujian pengguna",
    ]),
    defaultMentorId,
    0,
    3,
    now,
    now
  );

  const uxChapters = [
    {
      id: "bch-ux-1",
      title: "Bab 1: Riset Ringkas & Wireframing",
      lessons: [
        { id: "bls-ux-1", title: "Memahami Masalah Pengguna & User Flow", summary: "Langkah praktis merumuskan tujuan layar sebelum membuka kanvas desain.", duration: "13:40", preview: 1 },
        { id: "bls-ux-2", title: "Low-Fidelity Wireframe & Hierarki Informasi", summary: "Menata prioritas konten agar pengguna langsung paham aksi utama.", duration: "18:20", preview: 1 },
      ],
    },
    {
      id: "bch-ux-2",
      title: "Bab 2: Design System & Prototype",
      lessons: [
        { id: "bls-ux-3", title: "Membangun Color & Typography Style", summary: "Aturan kontras aksesibel dan pasangan ukuran huruf yang proporsional.", duration: "22:05", preview: 0 },
        { id: "bls-ux-4", title: "Auto Layout, Variants & Component Library", summary: "Mempercepat iterasi halaman web dan aplikasi mobile secara konsisten.", duration: "29:15", preview: 0 },
        { id: "bls-ux-5", title: "Interactive Prototyping & Handoff Developer", summary: "Menghubungkan alur layar dan menyiapkan catatan spesifikasi untuk tim dev.", duration: "24:30", preview: 0 },
      ],
    },
  ];

  uxChapters.forEach((ch, ci) => {
    insertChapter.run(ch.id, "bcrs-uiux-figma", ch.title, ci + 1, now, now);
    ch.lessons.forEach((l, li) => {
      insertLesson.run(l.id, ch.id, "bcrs-uiux-figma", l.title, l.summary, l.duration, l.preview, "[]", li + 1, now, now);
    });
  });

  // 4. Digital Marketing & SEO
  insertCourse.run(
    "bcrs-digital-marketing",
    "digital-marketing-seo-analytics",
    "Digital Marketing, SEO Teknis & Content Strategy",
    "Kuasai riset kata kunci, optimasi website agar mudah ditemukan di Google, serta evaluasi performa kampanye berbasis data.",
    "Cocok untuk pelaku UMKM, kreator konten, dan staf pemasaran yang ingin mendatangkan trafik organik berkelanjutan melalui konten relevan, struktur SEO on-page yang rapi, dan analitik terukur.",
    "Digital Marketing",
    "Semua Level",
    "/assets/belajar/digital-marketing.jpg",
    179000,
    "2 Jam 50 Menit",
    JSON.stringify(["Google Search Console", "Google Analytics", "Keyword Planner", "Meta Business Suite"]),
    JSON.stringify([
      "Meriset kata kunci bernilai tinggi sesuai intent audiens",
      "Mengoptimasi metadata, heading, dan kecepatan halaman",
      "Menyusun kalender konten bulanan untuk bisnis atau brand",
      "Membaca laporan trafik dan konversi sederhana",
    ]),
    defaultMentorId,
    0,
    4,
    now,
    now
  );

  const dmChapters = [
    {
      id: "bch-dm-1",
      title: "Bab 1: Strategi Audiens & SEO On-Page",
      lessons: [
        { id: "bls-dm-1", title: "Riset Intent Pencarian & Kata Kunci", summary: "Membedakan kata kunci informasi, perbandingan, dan transaksional.", duration: "15:10", preview: 1 },
        { id: "bls-dm-2", title: "Optimasi Judul, Meta Description & Heading", summary: "Praktik langsung menyusun struktur artikel dan landing page ramah SEO.", duration: "20:25", preview: 1 },
      ],
    },
    {
      id: "bch-dm-2",
      title: "Bab 2: Konten & Evaluasi Data",
      lessons: [
        { id: "bls-dm-3", title: "Kalender Konten & Copywriting Persuasif", summary: "Merancang topik yang menjawab masalah nyata audiens Anda.", duration: "18:45", preview: 0 },
        { id: "bls-dm-4", title: "Membaca Performa Search Console & Analytics", summary: "Mengidentifikasi halaman potensial untuk ditingkatkan peringkatnya.", duration: "21:15", preview: 0 },
      ],
    },
  ];

  dmChapters.forEach((ch, ci) => {
    insertChapter.run(ch.id, "bcrs-digital-marketing", ch.title, ci + 1, now, now);
    ch.lessons.forEach((l, li) => {
      insertLesson.run(l.id, ch.id, "bcrs-digital-marketing", l.title, l.summary, l.duration, l.preview, "[]", li + 1, now, now);
    });
  });
}

