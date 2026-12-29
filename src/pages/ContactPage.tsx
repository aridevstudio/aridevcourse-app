import { AlertCircle, Check, CheckCircle2, Copy, Info } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Breadcrumb } from "../components/shared/Breadcrumb";
import { Container } from "../components/shared/Container";
import { useSiteData } from "../context/SiteDataContext";
import { submitPublicInquiry } from "../lib/api";
import { buildBreadcrumbSchema, usePageSeo } from "../lib/seo";
import { isSafeHttpUrl } from "../lib/urlSafety";

interface ContactFormValues {
  fullName: string;
  email: string;
  phone: string;
  interest: string;
  format: "Online" | "Offline (Sukabumi)" | "Hybrid" | "Pelatihan Instansi";
  message: string;
}

interface ContactFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export function ContactPage() {
  const { courses, events, settings } = useSiteData();
  const [searchParams] = useSearchParams();

  usePageSeo({
    title: "Kontak & Konsultasi Program",
    description:
      "Konsultasikan pilihan kursus coding, private class, pelatihan korporasi, atau pendaftaran event bersama ARIDEV STUDIO CREATIVE.",
    canonicalPath: "/kontak",
    structuredData: buildBreadcrumbSchema([
      { name: "Beranda", path: "/" },
      { name: "Kontak", path: "/kontak" },
    ]),
  });

  const initialInterest = (() => {
    const programSlug = searchParams.get("program");
    const eventSlug = searchParams.get("event");
    const topic = searchParams.get("topik");

    if (programSlug === "private-class") return "Private Class / Mentoring";
    if (programSlug === "pelatihan-instansi")
      return "Pelatihan Korporasi / Instansi";

    if (programSlug) {
      const found = courses.find((c) => c.slug === programSlug);
      if (found) return `Program: ${found.title}`;
    }
    if (eventSlug) {
      const foundEvent = events.find((e) => e.slug === eventSlug);
      if (foundEvent) return `Event: ${foundEvent.title}`;
    }
    if (topic) return `Topik: ${topic}`;
    return "Konsultasi Pemilihan Program";
  })();

  const [values, setValues] = useState<ContactFormValues>({
    fullName: "",
    email: "",
    phone: "",
    interest: initialInterest,
    format: "Online",
    message: "",
  });

  useEffect(() => {
    setValues((prev) => ({ ...prev, interest: initialInterest }));
  }, [initialInterest]);

  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [preparedSummary, setPreparedSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function validate(form: ContactFormValues): ContactFormErrors {
    const nextErrors: ContactFormErrors = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = "Masukkan nama lengkap minimal 2 karakter.";
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(form.email.trim())) {
      nextErrors.email = "Masukkan alamat email yang valid.";
    }
    if (form.phone.trim()) {
      const digitsOnly = form.phone.replace(/[\s\-+()]/g, "");
      if (!/^\d{9,15}$/.test(digitsOnly)) {
        nextErrors.phone =
          "Nomor telepon/WhatsApp harus terdiri dari 9–15 digit angka.";
      }
    }
    if (form.message.trim().length < 10) {
      nextErrors.message =
        "Tuliskan pertanyaan atau kebutuhan belajar minimal 10 karakter.";
    }
    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    setCopied(false);
    setSavedNotice(null);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      setPreparedSummary(null);
      return;
    }

    const summary = [
      `Halo ${settings.brandName},`,
      `Nama: ${values.fullName.trim()}`,
      `Email: ${values.email.trim()}`,
      values.phone.trim() ? `No. Telepon/WA: ${values.phone.trim()}` : null,
      `Kebutuhan: ${values.interest}`,
      `Format Belajar: ${values.format}`,
      `Pesan: ${values.message.trim()}`,
    ]
      .filter(Boolean)
      .join("\n");

    setIsSubmitting(true);
    try {
      await submitPublicInquiry({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        interest: values.interest,
        format: values.format,
        message: values.message.trim(),
      });
      setSavedNotice("Pesan Anda telah tersimpan ke sistem kami dan siap ditindaklanjuti tim.");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Pesan belum dapat disimpan otomatis ke server. Anda tetap dapat mengirim melalui WhatsApp di bawah."
      );
    } finally {
      setIsSubmitting(false);
      setPreparedSummary(summary);
    }
  }

  async function handleCopySummary() {
    if (!preparedSummary) return;
    try {
      await navigator.clipboard.writeText(preparedSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const whatsappDirectUrl =
    settings.whatsappNumber && preparedSummary
      ? `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
          preparedSummary
        )}`
      : null;

  return (
    <>
      <section className="border-b border-slate-200 bg-white py-12 lg:py-14">
        <Container>
          <Breadcrumb
            items={[{ label: "Beranda", to: "/" }, { label: "Kontak" }]}
          />
          <div className="max-w-3xl space-y-3">
            <p className="text-sm font-semibold text-brand-700">
              Konsultasi & Informasi Pendaftaran
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Hubungi {settings.brandName}
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Diskusikan pemilihan program belajar, jadwal Private Class,
              pendaftaran kegiatan, atau kerja sama pelatihan instansi di
              Sukabumi maupun online.
            </p>
          </div>
        </Container>
      </section>

      <section className="bg-slate-50 py-12 lg:py-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Contact Info / Configuration Status */}
            <aside className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-lg font-bold text-slate-900">
                  Saluran Komunikasi Resmi
                </h2>
                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Cakupan Layanan
                    </dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {settings.regionFocus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Lokasi Tatap Muka
                    </dt>
                    <dd className="mt-1 text-slate-700">
                      {settings.officialAddress}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Jam Layanan
                    </dt>
                    <dd className="mt-1 text-slate-700">
                      {settings.operatingHours}
                    </dd>
                  </div>
                  {settings.whatsappNumber && /^\d{6,20}$/.test(settings.whatsappNumber.replace(/\D/g, "")) && (
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Nomor WhatsApp Resmi
                      </dt>
                      <dd className="mt-1">
                        <a
                          href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-sm font-medium text-brand-700 hover:underline"
                        >
                          {settings.whatsappDisplay}
                        </a>
                      </dd>
                    </div>
                  )}
                  {settings.contactEmail && (
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Alamat Email Resmi
                      </dt>
                      <dd className="mt-1">
                        <a
                          href={`mailto:${settings.contactEmail}`}
                          className="font-mono text-sm font-medium text-brand-700 hover:underline"
                        >
                          {settings.contactEmail}
                        </a>
                      </dd>
                    </div>
                  )}
                  {isSafeHttpUrl(settings.websiteUrl) && (
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Situs Perusahaan Resmi
                      </dt>
                      <dd className="mt-1">
                        <a
                          href={settings.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-brand-700 hover:underline"
                        >
                          {settings.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                        </a>
                      </dd>
                    </div>
                  )}
                  {((settings.instagram && isSafeHttpUrl(settings.instagram)) ||
                    (settings.linkedin && isSafeHttpUrl(settings.linkedin))) && (
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Media Sosial
                      </dt>
                      <dd className="mt-1.5 flex flex-wrap gap-4">
                        {settings.instagram && isSafeHttpUrl(settings.instagram) && (
                          <a
                            href={settings.instagram}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-slate-700 transition-colors hover:text-brand-700"
                          >
                            Instagram (@aridevstudio) ↗
                          </a>
                        )}
                        {settings.linkedin && isSafeHttpUrl(settings.linkedin) && (
                          <a
                            href={settings.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-slate-700 transition-colors hover:text-brand-700"
                          >
                            LinkedIn ↗
                          </a>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {(!settings.whatsappNumber || !settings.contactEmail) && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Konfigurasi Kontak Eksternal Belum Diisi
                    </p>
                    <p className="text-xs leading-relaxed text-amber-900">
                      Nomor WhatsApp dan email resmi masih menggunakan
                      placeholder di{" "}
                      <code className="font-mono">src/lib/constants.ts</code>.
                      Formulir tetap memvalidasi data Anda dan menyiapkan
                      ringkasan pesan siap salin tanpa berpura-pura mengirim
                      pesan eksternal.
                    </p>
                  </div>
                </div>
              )}
            </aside>

            {/* Consultation Form */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Formulir Konsultasi Program
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Lengkapi detail di bawah ini untuk menyusun pertanyaan atau
                  permintaan jadwal belajar Anda.
                </p>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="fullName"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Nama Lengkap <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="fullName"
                        name="fullName"
                        type="text"
                        required
                        value={values.fullName}
                        onChange={(e) =>
                          setValues({ ...values, fullName: e.target.value })
                        }
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={
                          errors.fullName ? "fullName-error" : undefined
                        }
                        placeholder="Contoh: Raka Pratama"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none"
                      />
                      {errors.fullName && (
                        <p
                          id="fullName-error"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{errors.fullName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Alamat Email <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={values.email}
                        onChange={(e) =>
                          setValues({ ...values, email: e.target.value })
                        }
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                          errors.email ? "email-error" : undefined
                        }
                        placeholder="nama@domain.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none"
                      />
                      {errors.email && (
                        <p
                          id="email-error"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="phone"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Nomor Telepon / WhatsApp (Opsional)
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={values.phone}
                        onChange={(e) =>
                          setValues({ ...values, phone: e.target.value })
                        }
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={
                          errors.phone ? "phone-error" : undefined
                        }
                        placeholder="08xxxxxxxxxx"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none"
                      />
                      {errors.phone && (
                        <p
                          id="phone-error"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{errors.phone}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="format"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Preferensi Format Belajar
                      </label>
                      <select
                        id="format"
                        name="format"
                        value={values.format}
                        onChange={(e) =>
                          setValues({
                            ...values,
                            format: e.target.value as ContactFormValues["format"],
                          })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                      >
                        <option value="Online">Online (Seluruh Indonesia)</option>
                        <option value="Offline (Sukabumi)">
                          Offline (Sukabumi & Sekitarnya)
                        </option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="Pelatihan Instansi">
                          Pelatihan Instansi / Korporasi
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="interest"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Program atau Topik yang Diminati
                    </label>
                    <input
                      id="interest"
                      name="interest"
                      type="text"
                      value={values.interest}
                      onChange={(e) =>
                        setValues({ ...values, interest: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="message"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Pesan atau Pertanyaan <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      required
                      value={values.message}
                      onChange={(e) =>
                        setValues({ ...values, message: e.target.value })
                      }
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={
                        errors.message ? "message-error" : undefined
                      }
                      placeholder="Ceritakan latar belakang belajar saat ini, jadwal yang diharapkan, atau jumlah peserta bila mewakili instansi..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none"
                    />
                    {errors.message && (
                      <p
                        id="message-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                      >
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{errors.message}</span>
                      </p>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-60"
                    >
                      {isSubmitting
                        ? "Mengirim & Menyimpan..."
                        : "Kirim Konsultasi"}
                    </button>
                  </div>
                </form>

                {preparedSummary && (
                  <div
                    role="status"
                    className="mt-6 space-y-4 rounded-xl border border-brand-200 bg-brand-50/70 p-5"
                  >
                    {savedNotice && (
                      <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                        <span>{savedNotice}</span>
                      </div>
                    )}
                    {submitError && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                        <span>{submitError}</span>
                      </div>
                    )}
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900">
                        Ringkasan Konsultasi Siap Dikirim
                      </p>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {whatsappDirectUrl
                          ? "Anda juga dapat langsung melanjutkan percakapan melalui WhatsApp resmi atau menyalin ringkasan pesan di bawah."
                          : "Data formulir telah divalidasi. Salin ringkasan di bawah untuk dikirim ke tim kami."}
                      </p>
                    </div>

                    <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-800">
                      {preparedSummary}
                    </pre>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-50"
                      >
                        {copied ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5 text-emerald-700"
                              aria-hidden="true"
                            />
                            <span>Tersalin ke Clipboard</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Salin Ringkasan Konsultasi</span>
                          </>
                        )}
                      </button>

                      {whatsappDirectUrl && (
                        <a
                          href={whatsappDirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                        >
                          Kirim via WhatsApp Resmi
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
