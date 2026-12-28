import { Search, X } from "lucide-react";
import type { LearningFormat, LearningPathType } from "../../types/course";

interface CourseFilterProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedPath: "all" | LearningPathType;
  onPathChange: (value: "all" | LearningPathType) => void;
  selectedFormat: "all" | LearningFormat;
  onFormatChange: (value: "all" | LearningFormat) => void;
  totalResults: number;
}

export function CourseFilter({
  searchQuery,
  onSearchChange,
  selectedPath,
  onPathChange,
  selectedFormat,
  onFormatChange,
  totalResults,
}: CourseFilterProps) {
  const pathOptions: { value: "all" | LearningPathType; label: string }[] = [
    { value: "all", label: "Semua Jalur" },
    { value: "hard-skills", label: "Hard Skills" },
    { value: "soft-skills", label: "Soft Skills" },
  ];

  const formatOptions: ("all" | LearningFormat)[] = [
    "all",
    "Online",
    "Offline",
    "Hybrid",
  ];

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 lg:max-w-md">
          <label htmlFor="course-search" className="sr-only">
            Cari nama program atau keterampilan
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="course-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari program, mis. Web Development, Python, UI/UX..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Hapus kata kunci pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Interactive Path Tabs */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            role="group"
            aria-label="Filter jalur pembelajaran"
          >
            {pathOptions.map((opt) => {
              const active = selectedPath === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onPathChange(opt.value)}
                  className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="format-filter" className="text-xs font-medium text-slate-600">
              Format:
            </label>
            <select
              id="format-filter"
              value={selectedFormat}
              onChange={(e) =>
                onFormatChange(e.target.value as "all" | LearningFormat)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-brand-700 focus:bg-white focus:outline-none"
            >
              {formatOptions.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt === "all" ? "Semua Format" : fmt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          Menampilkan{" "}
          <strong className="font-mono font-semibold tabular-nums text-slate-900">
            {totalResults}
          </strong>{" "}
          program pembelajaran
        </span>
        {(searchQuery || selectedPath !== "all" || selectedFormat !== "all") && (
          <button
            type="button"
            onClick={() => {
              onSearchChange("");
              onPathChange("all");
              onFormatChange("all");
            }}
            className="font-medium text-brand-700 hover:underline"
          >
            Reset filter
          </button>
        )}
      </div>
    </div>
  );
}
