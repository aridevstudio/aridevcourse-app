import { ArrowRight, CalendarCheck, Clock, Monitor } from "lucide-react";
import { Link } from "react-router-dom";
import type { Course } from "../../types/course";
import { formatCourseLevel, formatRupiah } from "../../lib/utils";
import { ArtworkThumbnail } from "../shared/ArtworkThumbnail";

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-brand-300">
      <Link to={`/kursus/${course.slug}`} className="block overflow-hidden">
        <ArtworkThumbnail
          src={course.thumbnail}
          alt={`Ilustrasi kursus ${course.title}`}
          kicker={course.category}
          title={course.title}
          variant="course"
          accent={course.visualAccent}
          aspectClass="aspect-square"
        />
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
          <span className="text-brand-700">{course.category}</span>
          <span aria-hidden="true">·</span>
          <span>{formatCourseLevel(course.level, course.levelLabelId)}</span>
        </div>

        <h3 className="mt-2.5 text-lg font-semibold leading-snug text-slate-900">
          <Link
            to={`/kursus/${course.slug}`}
            className="transition-colors hover:text-brand-700"
          >
            {course.title}
          </Link>
        </h3>

        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
          {course.description}
        </p>

        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="font-mono tabular-nums">{course.duration}</span>
            {typeof course.totalMeetings === "number" && course.totalMeetings > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono font-medium tabular-nums text-slate-700">
                  {course.totalMeetings} Pertemuan
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Monitor className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{course.format.join(" / ")}</span>
          </div>
          <div className="flex items-start gap-2 pt-0.5 text-[11px] leading-snug text-brand-700">
            <CalendarCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Jadwal dapat disesuaikan dengan waktu siswa.</span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[11px] text-slate-500">Biaya Program</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
              {formatRupiah(course.price)}
            </p>
          </div>
          <Link
            to={`/kursus/${course.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-brand-700 hover:bg-brand-700 hover:text-white"
          >
            <span>Lihat Detail</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
