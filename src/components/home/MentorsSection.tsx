import { ArrowRight, ExternalLink, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteData } from "../../context/SiteDataContext";
import { isSafeHttpUrl } from "../../lib/urlSafety";
import { Container } from "../shared/Container";
import { SectionHeading } from "../shared/SectionHeading";
import { Skeleton, SkeletonStatus } from "../shared/Skeleton";

interface MentorsSectionProps {
  compact?: boolean;
}

function resolvePhotoPositionClass(pos?: string): string {
  if (!pos) return "object-top";
  if (pos.startsWith("object-")) return pos;
  switch (pos) {
    case "center":
      return "object-center";
    case "bottom":
      return "object-bottom";
    case "top":
    default:
      return "object-top";
  }
}

export function MentorsSection({ compact = false }: MentorsSectionProps) {
  const { mentors, isLoaded } = useSiteData();
  return (
    <section
      id="mentor"
      className={`border-b border-slate-200 py-12 sm:py-16 lg:py-20 ${
        compact ? "bg-slate-50" : "bg-white"
      }`}
    >
      <Container>
        <SectionHeading
          kicker="Mentor Pembimbing"
          title="Dibimbing Praktisi Berpengalaman"
          description={
            compact
              ? "Mengenal pembimbing inti di balik kelas teknis, Microsoft Office, IoT, dan public speaking."
              : "Belajar langsung bersama mentor yang berpengalaman di bidang rekayasa perangkat lunak, desain digital, komunikasi publik, Microsoft Office, dan IoT."
          }
          action={
            compact ? (
              <Link
                to="/galeri#mentor"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                <span>Detail Profil & Sertifikasi</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/kontak?program=private-class"
                className="inline-flex items-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                Konsultasi dengan Mentor
              </Link>
            )
          }
        />

        {!isLoaded ? (
          <SkeletonStatus
            label="Memuat profil mentor..."
            className={`mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2 ${
              compact ? "lg:mt-8" : "lg:mt-10 lg:gap-8"
            }`}
          >
            {[1, 2].map((i) => (
              <div
                key={i}
                className="flex flex-row items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <Skeleton className="aspect-[3/4] w-28 shrink-0 rounded-none sm:w-36" />
                <div className="flex-1 space-y-2.5 p-5">
                  <Skeleton className="h-3 w-36" />
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </SkeletonStatus>
        ) : mentors.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Belum ada profil mentor yang dipublikasikan.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Profil mentor pembimbing akan tampil di sini setelah ditambahkan melalui dashboard Admin.
            </p>
          </div>
        ) : (
          <div
            className={`mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2 ${
              compact ? "lg:mt-8" : "lg:mt-10 lg:gap-8"
            }`}
          >
            {mentors.map((mentor) =>
            compact ? (
              <article
                key={mentor.id}
                className="flex flex-row items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="aspect-[3/4] w-28 shrink-0 overflow-hidden bg-slate-100 sm:w-36">
                  <img
                    src={mentor.photo}
                    alt={`Potret ${mentor.name}, ${mentor.role}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className={`h-full w-full object-cover ${resolvePhotoPositionClass(
                      mentor.photoPosition
                    )}`}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <p className="text-[11px] font-medium text-brand-700 sm:text-xs">
                      {mentor.industryBackground} ·{" "}
                      <span className="font-mono tabular-nums text-slate-500">
                        {mentor.experienceLabel}
                      </span>
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
                      {mentor.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-700">
                      {mentor.role}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {mentor.bio}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="text-slate-500">
                      {mentor.specialties.slice(0, 3).join(" · ")}
                    </span>
                    <Link
                      to="/galeri#mentor"
                      className="font-semibold text-brand-700 hover:underline"
                    >
                      Lihat Detail →
                    </Link>
                  </div>
                </div>
              </article>
            ) : (
              <article
                key={mentor.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 sm:flex-row"
              >
                {/* Tidy vertical portrait frame */}
                <div className="aspect-[3/4] w-full shrink-0 overflow-hidden bg-slate-100 sm:w-52 md:w-56">
                  <img
                    src={mentor.photo}
                    alt={`Potret ${mentor.name}, ${mentor.role}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className={`h-full w-full object-cover ${resolvePhotoPositionClass(
                      mentor.photoPosition
                    )}`}
                  />
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                    <span className="text-brand-700">
                      {mentor.industryBackground}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {mentor.experienceLabel}
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {mentor.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {mentor.role}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {mentor.bio}
                  </p>

                  {mentor.experienceHighlights &&
                    mentor.experienceHighlights.length > 0 && (
                      <div className="mt-4 border-t border-slate-200 pt-3.5">
                        <p className="text-xs font-semibold text-slate-900">
                          Pengalaman Inti
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                          {mentor.experienceHighlights.map((exp) => (
                            <li key={exp}>· {exp}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                  <div className="mt-4 border-t border-slate-200 pt-3.5">
                    <p className="text-xs font-semibold text-slate-900">
                      {mentor.credentialsTitle ?? "Sertifikasi Inti"}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {mentor.certifications.map((cert) => (
                        <li
                          key={cert}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                        >
                          <ShieldCheck
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700"
                            aria-hidden="true"
                          />
                          <span>{cert}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto space-y-2.5 pt-4">
                    <p className="border-t border-slate-200 pt-3 text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Fokus:
                      </span>{" "}
                      {mentor.specialties.join(" · ")}
                    </p>

                    {mentor.portfolioUrl && isSafeHttpUrl(mentor.portfolioUrl) && (
                      <a
                        href={mentor.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
                      >
                        <span>Portofolio & Sertifikat Lengkap</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          )}
          </div>
        )}
      </Container>
    </section>
  );
}
