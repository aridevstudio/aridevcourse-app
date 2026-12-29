import type { ReactNode } from "react";

interface SkeletonProps {
  className?: string;
  tone?: "light" | "dark";
}

export function Skeleton({ className = "", tone = "light" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`${
        tone === "dark" ? "skeleton-shimmer-dark" : "skeleton-shimmer"
      } rounded-lg ${className}`}
    />
  );
}

export function SkeletonStatus({
  label = "Memuat konten...",
  className = "",
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function HeroSpotlightSkeleton() {
  return (
    <SkeletonStatus
      label="Memuat kelas unggulan..."
      className="mx-auto flex aspect-square w-full max-w-md flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-slate-900 p-6 lg:mr-0 lg:ml-auto"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Skeleton tone="dark" className="h-3.5 w-20" />
          <Skeleton tone="dark" className="h-3.5 w-16" />
          <Skeleton tone="dark" className="h-3.5 w-24" />
        </div>
        <Skeleton tone="dark" className="h-6 w-4/5" />
        <Skeleton tone="dark" className="h-4 w-40" />
      </div>
    </SkeletonStatus>
  );
}

export function CourseCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonStatus
      label="Memuat daftar kelas video..."
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
        >
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div className="space-y-2.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3 w-36" />
            </div>
            <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-3.5">
              <div className="space-y-1.5">
                <Skeleton className="h-2.5 w-16" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-3.5 w-12" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function BelajarDetailSkeleton() {
  return (
    <SkeletonStatus label="Memuat detail kelas..." className="bg-slate-50 pb-16">
      <div className="bg-brand-950">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <Skeleton tone="dark" className="h-3.5 w-40" />
          <div className="mt-5 grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <Skeleton tone="dark" className="h-3.5 w-48" />
              <Skeleton tone="dark" className="h-9 w-5/6" />
              <Skeleton tone="dark" className="h-9 w-2/3" />
              <Skeleton tone="dark" className="h-4 w-full max-w-xl" />
              <div className="flex flex-wrap gap-4 pt-2">
                <Skeleton tone="dark" className="h-4 w-28" />
                <Skeleton tone="dark" className="h-4 w-32" />
                <Skeleton tone="dark" className="h-4 w-36" />
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-white/15 bg-slate-900 lg:mr-0 lg:ml-auto">
                <Skeleton tone="dark" className="aspect-square w-full rounded-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-8 lg:col-span-8">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <Skeleton className="h-6 w-40" />
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="flex items-center justify-between py-4">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <aside className="lg:col-span-4">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        </aside>
      </div>
    </SkeletonStatus>
  );
}

export function BelajarPlayerSkeleton() {
  return (
    <SkeletonStatus
      label="Memuat ruang belajar video..."
      className="flex min-h-screen flex-col bg-slate-50"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-48 sm:w-64" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="hidden h-2.5 w-28 sm:block" />
          <Skeleton className="h-8 w-20" />
        </div>
      </div>

      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="min-w-0 flex-1">
          <div className="bg-brand-950">
            <div className="mx-auto max-w-5xl">
              <Skeleton tone="dark" className="aspect-video w-full rounded-none" />
            </div>
          </div>
          <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-52" />
                <Skeleton className="h-7 w-72 sm:w-96" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-9 w-24 rounded-xl" />
                <Skeleton className="h-9 w-32 rounded-xl" />
                <Skeleton className="h-9 w-24 rounded-xl" />
              </div>
            </div>
            <div className="flex gap-4 border-b border-slate-200 pb-2.5">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-20" />
            </div>
            <div className="space-y-2.5">
              <Skeleton className="h-4 w-full max-w-2xl" />
              <Skeleton className="h-4 w-5/6 max-w-xl" />
              <Skeleton className="h-4 w-2/3 max-w-lg" />
            </div>
          </div>
        </div>

        <aside className="hidden w-80 shrink-0 border-l border-slate-200 bg-white lg:block xl:w-96">
          <div className="space-y-2 border-b border-slate-200 px-5 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="flex items-start gap-3 px-5 py-3.5">
                <Skeleton className="mt-0.5 h-4 w-4 shrink-0 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-4/5" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </SkeletonStatus>
  );
}

export function DiscussionListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonStatus label="Memuat diskusi materi..." className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="space-y-2 rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-16" />
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function EventTicketSidebarSkeleton() {
  return (
    <SkeletonStatus
      label="Memuat status tiket..."
      className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-28" />
        </div>
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
    </SkeletonStatus>
  );
}

export function BelajarDashboardSkeleton({
  tab,
}: {
  tab: "kelas" | "tiket" | "pembayaran" | "sertifikat" | "profil";
}) {
  if (tab === "tiket") {
    return (
      <SkeletonStatus label="Memuat tiket event..." className="grid gap-5 md:grid-cols-2">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-8 w-36" />
            </div>
          </div>
        ))}
      </SkeletonStatus>
    );
  }

  if (tab === "pembayaran") {
    return (
      <SkeletonStatus label="Memuat riwayat pembayaran..." className="space-y-6">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3.5 w-full max-w-xl" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <AdminTableSkeleton columns={5} rows={3} />
      </SkeletonStatus>
    );
  }

  if (tab === "sertifikat") {
    return (
      <SkeletonStatus
        label="Memuat daftar sertifikat..."
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <Skeleton className="h-6 w-6 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          </div>
        ))}
      </SkeletonStatus>
    );
  }

  if (tab === "profil") {
    return (
      <SkeletonStatus
        label="Memuat profil akun..."
        className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3.5 w-3/4" />
        <div className="space-y-3 pt-2">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-xl" />
        </div>
      </SkeletonStatus>
    );
  }

  return (
    <SkeletonStatus
      label="Memuat daftar kelas Anda..."
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
        >
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function CanvasPreviewSkeleton({
  variant,
}: {
  variant: "certificate" | "ticket" | "proof";
}) {
  if (variant === "ticket") {
    return (
      <SkeletonStatus
        label="Menyiapkan kartu peserta digital..."
        className="w-full max-w-3xl overflow-hidden rounded-xl border border-slate-300 bg-white p-6 shadow-lg sm:p-8"
      >
        <div className="grid aspect-[16/9] items-center gap-6 sm:grid-cols-12">
          <div className="flex flex-col items-center justify-center gap-3 sm:col-span-4">
            <Skeleton className="h-32 w-32 rounded-xl sm:h-40 sm:w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="space-y-3.5 sm:col-span-8">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-7 w-4/5" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </SkeletonStatus>
    );
  }

  if (variant === "proof") {
    return (
      <SkeletonStatus
        label="Memuat berkas bukti pembayaran..."
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5"
      >
        <Skeleton className="aspect-[3/4] w-full max-h-[55vh] rounded-lg" />
      </SkeletonStatus>
    );
  }

  return (
    <SkeletonStatus
      label="Menyiapkan pratinjau sertifikat..."
      className="w-full max-w-2xl rounded-lg border border-slate-300 bg-white p-6 shadow-lg sm:p-10"
    >
      <div className="flex aspect-[1.414/1] flex-col items-center justify-between border border-slate-100 p-6">
        <Skeleton className="h-4 w-48" />
        <div className="w-full space-y-3 text-center">
          <Skeleton className="mx-auto h-7 w-64" />
          <Skeleton className="mx-auto h-4 w-80 max-w-full" />
          <Skeleton className="mx-auto h-5 w-52" />
        </div>
        <div className="flex w-full items-end justify-between px-4">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-12 w-28" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function AdminAuthCheckingSkeleton() {
  return (
    <SkeletonStatus label="Memeriksa sesi admin..." className="mt-6 space-y-4">
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-11 w-full rounded-xl" />
    </SkeletonStatus>
  );
}

export function AdminOverviewSkeleton() {
  return (
    <SkeletonStatus label="Memuat ringkasan dashboard admin..." className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <Skeleton className="h-5 w-28" />
        <div className="flex flex-wrap gap-2.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-8 w-36" />
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-2 border-t border-slate-100 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3.5 w-72 max-w-full" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

export function AdminTableSkeleton({
  columns = 5,
  rows = 5,
}: {
  columns?: number;
  rows?: number;
}) {
  return (
    <SkeletonStatus
      label="Memuat data tabel..."
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton key={c} className="h-3.5 w-20" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid items-center gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, c) => (
              <div key={c} className="space-y-1.5">
                <Skeleton className={c === 0 ? "h-4 w-4/5" : "h-3.5 w-2/3"} />
                {c === 0 && <Skeleton className="h-3 w-1/2" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

export function AdminListCardsSkeleton({
  rows = 4,
  withThumbnail = false,
}: {
  rows?: number;
  withThumbnail?: boolean;
}) {
  return (
    <SkeletonStatus label="Memuat daftar data..." className="space-y-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-1 items-start gap-3">
            {withThumbnail && <Skeleton className="h-16 w-16 shrink-0" />}
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-44" />
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-8 w-8" />
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function AdminMediaGridSkeleton({
  variant = "gallery",
  count = 6,
}: {
  variant?: "gallery" | "mentor";
  count?: number;
}) {
  if (variant === "mentor") {
    return (
      <SkeletonStatus
        label="Memuat daftar mentor..."
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <Skeleton className="h-24 w-20 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <Skeleton className="h-5 w-12" />
                </div>
                <Skeleton className="h-3 w-full" />
              </div>
              <div className="flex gap-2 pt-3">
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-7 w-8" />
              </div>
            </div>
          </div>
        ))}
      </SkeletonStatus>
    );
  }

  return (
    <SkeletonStatus
      label="Memuat galeri dokumentasi..."
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
        >
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex justify-between pt-2">
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-7 w-8" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function AdminFormSkeleton({ fields = 8 }: { fields?: number }) {
  return (
    <SkeletonStatus label="Memuat formulir pengaturan..." className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

export function AdminCertificatesSkeleton() {
  return (
    <SkeletonStatus label="Memuat editor sertifikat..." className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-24 rounded-xl" />
          <Skeleton className="h-10 w-24 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <Skeleton className="aspect-[1.414/1] w-full rounded-xl" />
        </div>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function AdminReportsSkeleton() {
  return (
    <SkeletonStatus label="Memuat laporan keuangan..." className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4">
          <Skeleton className="h-5 w-36" />
          {[1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}

export function AdminUserDetailSkeleton() {
  return (
    <SkeletonStatus label="Memuat detail pengguna..." className="space-y-5 py-2">
      <div className="flex items-center gap-3.5 border-b border-slate-200 pb-4">
        <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3.5 w-64" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
      <AdminTableSkeleton columns={4} rows={3} />
    </SkeletonStatus>
  );
}

export function PublicCatalogSkeleton({
  count = 3,
  label = "Memuat katalog...",
}: {
  count?: number;
  label?: string;
}) {
  return (
    <SkeletonStatus
      label={label}
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
        >
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-3 p-6">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function PublicDetailSkeleton({ label = "Memuat detail halaman..." }: { label?: string }) {
  return (
    <SkeletonStatus label={label} className="bg-slate-50 py-12 lg:py-16">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-48" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-9 w-5/6" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="mx-auto aspect-square w-full max-w-md rounded-2xl lg:mr-0 lg:ml-auto" />
          </div>
        </div>
      </div>
    </SkeletonStatus>
  );
}
