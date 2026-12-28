import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileJson,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { formatReadableError } from "../../lib/api";
import {
  BACKUP_COLLECTIONS,
  exportFirestoreBackup,
  getLastBackupMeta,
  importFirestoreBackup,
  parseAndValidateBackupFile,
  type BackupCollectionName,
  type BackupImportResult,
  type BackupProgress,
  type BackupRestoreMode,
  type LastBackupMeta,
  type ParsedBackupPreview,
} from "../../lib/backupApi";

interface BackupManagerProps {
  onDataChange: () => void;
}

const GROUPS = [
  "Konten Website",
  "LMS Kelas Video",
  "Pengguna & Transaksi",
] as const;

function formatDateTimeId(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupManager({ onDataChange }: BackupManagerProps) {
  const [lastBackup, setLastBackup] = useState<LastBackupMeta | null>(() =>
    getLastBackupMeta()
  );

  // Export state
  const [exportSelected, setExportSelected] = useState<BackupCollectionName[]>(() =>
    BACKUP_COLLECTIONS.map((c) => c.name)
  );
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportPercent, setExportPercent] = useState(0);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [exportWarnings, setExportWarnings] = useState<string[]>([]);
  const [exportError, setExportError] = useState<string | null>(null);

  // Import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedBackupPreview | null>(null);
  const [importSelected, setImportSelected] = useState<BackupCollectionName[]>([]);
  const [restoreMode, setRestoreMode] = useState<BackupRestoreMode>("merge");
  const [confirmText, setConfirmText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<BackupProgress | null>(null);
  const [importResult, setImportResult] = useState<BackupImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const groupedExportCollections = useMemo(
    () =>
      GROUPS.map((group) => ({
        group,
        items: BACKUP_COLLECTIONS.filter((c) => c.group === group),
      })),
    []
  );

  function toggleExportCol(name: BackupCollectionName) {
    setExportSelected((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  }

  function selectExportPreset(preset: "all" | "content" | "lms" | "no_proofs") {
    if (preset === "all") {
      setExportSelected(BACKUP_COLLECTIONS.map((c) => c.name));
    } else if (preset === "no_proofs") {
      setExportSelected(
        BACKUP_COLLECTIONS.filter((c) => c.name !== "belajar_payment_proofs").map(
          (c) => c.name
        )
      );
    } else if (preset === "content") {
      setExportSelected(
        BACKUP_COLLECTIONS.filter((c) => c.group === "Konten Website").map(
          (c) => c.name
        )
      );
    } else {
      setExportSelected(
        BACKUP_COLLECTIONS.filter((c) => c.group !== "Konten Website").map(
          (c) => c.name
        )
      );
    }
  }

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    setExportSuccess(null);
    setExportWarnings([]);
    setExportPercent(0);
    setExportStatus("Menyiapkan backup database...");

    try {
      const res = await exportFirestoreBackup({
        collections: exportSelected,
        includeProofs: exportSelected.includes("belajar_payment_proofs"),
        onProgress: (msg, current, total) => {
          setExportStatus(msg);
          setExportPercent(total > 0 ? Math.round((current / total) * 100) : 0);
        },
      });
      setExportPercent(100);
      setExportSuccess(
        `Backup berhasil diunduh: ${res.fileName} (${res.totalDocs} dokumen dari ${exportSelected.length} koleksi).`
      );
      setExportWarnings(res.warnings);
      setLastBackup(getLastBackupMeta());
    } catch (err) {
      setExportError(formatReadableError(err, "Gagal membuat file backup JSON."));
    } finally {
      setExporting(false);
      setExportStatus(null);
    }
  }

  async function handleFilePicked(file: File | undefined) {
    if (!file) return;
    setParsing(true);
    setParseError(null);
    setImportError(null);
    setImportResult(null);
    setPreview(null);
    setConfirmText("");

    try {
      const parsed = await parseAndValidateBackupFile(file);
      setPreview(parsed);
      setImportSelected(
        parsed.availableCollections
          .filter((c) => c.validCount > 0 || restoreMode === "replace")
          .map((c) => c.meta.name)
      );
    } catch (err) {
      setParseError(formatReadableError(err, "File backup tidak valid."));
    } finally {
      setParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    void handleFilePicked(e.target.files?.[0]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void handleFilePicked(e.dataTransfer.files?.[0]);
  }

  function toggleImportCol(name: BackupCollectionName) {
    setImportSelected((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  }

  function clearPreview() {
    setPreview(null);
    setImportSelected([]);
    setImportResult(null);
    setImportError(null);
    setParseError(null);
    setConfirmText("");
  }

  const canRunImport =
    Boolean(preview) &&
    importSelected.length > 0 &&
    !importing &&
    (restoreMode !== "replace" || confirmText.trim().toUpperCase() === "RESTORE");

  async function handleRunImport() {
    if (!preview || !canRunImport) return;
    setImporting(true);
    setImportError(null);
    setImportResult(null);
    setImportProgress({
      phase: "reading",
      currentCollection: "",
      completed: 0,
      total: 1,
      message: "Memulai proses pemulihan database...",
    });

    try {
      const result = await importFirestoreBackup(preview, {
        mode: restoreMode,
        collections: importSelected,
        onProgress: setImportProgress,
      });
      setImportResult(result);
      setConfirmText("");
      onDataChange();
    } catch (err) {
      setImportError(
        formatReadableError(err, "Gagal memulihkan data dari file backup.")
      );
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  }

  const importPercent =
    importProgress && importProgress.total > 0
      ? Math.min(100, Math.round((importProgress.completed / importProgress.total) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Backup &amp; Restore Database
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Unduh cadangan penuh seluruh data Firebase Firestore ke file JSON dan pulihkan kembali kapan saja jika terjadi kesalahan atau kehilangan data.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-right">
          <p className="text-[11px] font-semibold text-slate-500">Backup Terakhir</p>
          <p className="font-mono text-xs font-bold text-slate-900">
            {lastBackup ? formatDateTimeId(lastBackup.exportedAt) : "Belum pernah"}
          </p>
          {lastBackup && (
            <p className="text-[11px] text-slate-500 tabular-nums">
              {lastBackup.totalDocs} dokumen · {lastBackup.collectionsCount} koleksi
            </p>
          )}
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* EXPORT CARD */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Download className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  1. Buat Backup (Export JSON)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Dilengkapi checksum SHA-256 untuk memverifikasi integritas file saat di-import kembali.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all" as const, label: "Semua Koleksi" },
                { id: "no_proofs" as const, label: "Tanpa Bukti Transfer" },
                { id: "content" as const, label: "Konten Website" },
                { id: "lms" as const, label: "LMS & Transaksi" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectExportPreset(preset.id)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="max-h-[420px] space-y-4 overflow-y-auto pr-1">
              {groupedExportCollections.map(({ group, items }) => (
                <div key={group} className="space-y-1.5">
                  <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    {group}
                  </p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {items.map((col) => {
                      const checked = exportSelected.includes(col.name);
                      return (
                        <label
                          key={col.name}
                          className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 text-xs hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleExportCol(col.name)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-700"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900">{col.label}</p>
                            <p className="text-[11px] text-slate-500">{col.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {exporting && (
              <div className="space-y-1.5 rounded-xl border border-brand-200 bg-brand-50 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-brand-900">
                  <span>{exportStatus ?? "Memproses..."}</span>
                  <span className="font-mono tabular-nums">{exportPercent}%</span>
                </div>
                <progress
                  value={exportPercent}
                  max={100}
                  aria-label="Progres export backup"
                  className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-brand-700 [&::-webkit-progress-bar]:bg-brand-100 [&::-webkit-progress-value]:bg-brand-700 [&::-webkit-progress-value]:transition-all"
                />
              </div>
            )}

            {exportSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>{exportSuccess}</span>
              </div>
            )}

            {exportWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                <p className="font-bold">Catatan Export:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {exportWarnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {exportError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
              >
                {exportError}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500 tabular-nums">
              {exportSelected.length} dari {BACKUP_COLLECTIONS.length} koleksi dipilih
            </span>
            <button
              type="button"
              disabled={exporting || exportSelected.length === 0}
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{exporting ? "Membuat Backup..." : "Download Backup JSON"}</span>
            </button>
          </div>
        </section>

        {/* IMPORT / RESTORE CARD */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                <Upload className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  2. Pulihkan Database (Import JSON)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Pilih file backup `.json` untuk melihat pratinjau isi data sebelum dipulihkan ke Firebase Firestore.
                </p>
              </div>
            </div>

            {!preview ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                  dragging
                    ? "border-brand-700 bg-brand-50/50"
                    : "border-slate-300 bg-slate-50/60"
                }`}
              >
                <FileJson className="h-10 w-10 text-slate-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {parsing
                    ? "Memeriksa dan memvalidasi file..."
                    : "Tarik & lepas file backup .json di sini"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Mendukung file Backup v1 &amp; v2 dari panel Admin (maks. 40 MB)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={parsing}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pilih File JSON</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Preview Header */}
                <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {preview.fileName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                      {formatFileSize(preview.fileSizeBytes)} · {preview.totalDocs} dokumen · Versi v{preview.schemaVersion} · {formatDateTimeId(preview.exportedAt)}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold">
                      {preview.checksumStatus === "valid" ? (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          <span className="text-emerald-800">Checksum integritas valid</span>
                        </>
                      ) : preview.checksumStatus === "mismatch" ? (
                        <>
                          <AlertTriangle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                          <span className="text-red-700">Checksum tidak cocok</span>
                        </>
                      ) : (
                        <span className="text-amber-800">File lama (tanpa checksum)</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={clearPreview}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    aria-label="Hapus file pratinjau"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {preview.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                    <p className="font-bold">Peringatan Validasi:</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {preview.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Collections Checklist */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                      Pilih Koleksi yang Dipulihkan
                    </p>
                    <div className="flex gap-2 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() =>
                          setImportSelected(
                            preview.availableCollections.map((c) => c.meta.name)
                          )
                        }
                        className="text-brand-700 hover:underline"
                      >
                        Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportSelected([])}
                        className="text-slate-500 hover:underline"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>
                  <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                    {preview.availableCollections.map((item) => {
                      const checked = importSelected.includes(item.meta.name);
                      return (
                        <label
                          key={item.meta.name}
                          className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-xs hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleImportCol(item.meta.name)}
                              className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-700"
                            />
                            <span className="font-semibold text-slate-900">
                              {item.meta.label}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                            {item.validCount} dok
                            {item.invalidCount > 0 ? ` (${item.invalidCount} dilewati)` : ""}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Restore Mode */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    Mode Pemulihan
                  </p>
                  <div className="space-y-2">
                    {[
                      {
                        id: "merge" as BackupRestoreMode,
                        title: "Gabung & Perbarui (Disarankan)",
                        desc: "Menambah data baru dan memperbarui data yang ID-nya sama. Data lain tetap aman.",
                      },
                      {
                        id: "insert_only" as BackupRestoreMode,
                        title: "Hanya Tambah Data Baru",
                        desc: "Hanya memulihkan dokumen yang belum ada. Data aktif saat ini tidak akan diubah.",
                      },
                      {
                        id: "replace" as BackupRestoreMode,
                        title: "Timpa Penuh Koleksi Terpilih",
                        desc: "Menghapus dokumen yang tidak ada di file backup setelah semua data backup berhasil ditulis.",
                      },
                    ].map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                          restoreMode === opt.id
                            ? opt.id === "replace"
                              ? "border-red-300 bg-red-50/70"
                              : "border-brand-300 bg-brand-50/60"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="restoreMode"
                          checked={restoreMode === opt.id}
                          onChange={() => {
                            setRestoreMode(opt.id);
                            setConfirmText("");
                          }}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="block font-semibold text-slate-900">
                            {opt.title}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-600">
                            {opt.desc}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {restoreMode === "replace" && (
                  <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
                    <p className="font-bold">
                      Konfirmasi Mode Timpa Penuh
                    </p>
                    <p className="text-[11px]">
                      Disarankan melakukan backup terlebih dahulu sebelum memakai mode ini. Ketik{" "}
                      <strong className="font-mono">RESTORE</strong> di bawah untuk mengaktifkan tombol pulihkan.
                    </p>
                    <input
                      type="text"
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder="Ketik RESTORE"
                      className="w-full rounded-lg border border-red-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                    />
                  </div>
                )}
              </div>
            )}

            {parseError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
              >
                {parseError}
              </div>
            )}

            {importProgress && (
              <div className="space-y-1.5 rounded-xl border border-brand-200 bg-brand-50 p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-brand-900">
                  <span>{importProgress.message}</span>
                  <span className="font-mono tabular-nums">{importPercent}%</span>
                </div>
                <progress
                  value={importPercent}
                  max={100}
                  aria-label="Progres pemulihan database"
                  className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-brand-700 [&::-webkit-progress-bar]:bg-brand-100 [&::-webkit-progress-value]:bg-brand-700 [&::-webkit-progress-value]:transition-all"
                />
              </div>
            )}

            {importError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-800"
              >
                {importError}
              </div>
            )}
          </div>

          {preview && (
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-500 tabular-nums">
                {importSelected.length} koleksi akan dipulihkan
              </span>
              <button
                type="button"
                disabled={!canRunImport}
                onClick={() => void handleRunImport()}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50 ${
                  restoreMode === "replace"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-brand-950 hover:bg-brand-900"
                }`}
              >
                <DatabaseBackup className="h-4 w-4" aria-hidden="true" />
                <span>{importing ? "Memulihkan..." : "Mulai Restore Database"}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Restore Result Table */}
      {importResult && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`h-5 w-5 ${
                  importResult.totalFailed > 0 ? "text-amber-600" : "text-emerald-700"
                }`}
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Hasil Pemulihan Database
                </h3>
                <p className="text-xs text-slate-600 tabular-nums">
                  {importResult.totalCreated} baru · {importResult.totalUpdated} diperbarui ·{" "}
                  {importResult.totalSkipped} dilewati · {importResult.totalDeleted} dihapus ·{" "}
                  {importResult.totalFailed} gagal
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setImportResult(null)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Tutup Laporan
            </button>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                  <th className="px-4 py-2.5">Koleksi</th>
                  <th className="px-4 py-2.5 text-right">Baru</th>
                  <th className="px-4 py-2.5 text-right">Diperbarui</th>
                  <th className="px-4 py-2.5 text-right">Dilewati</th>
                  <th className="px-4 py-2.5 text-right">Dihapus</th>
                  <th className="px-4 py-2.5 text-right">Gagal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {importResult.details.map((row) => (
                  <tr key={row.collection}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">{row.label}</p>
                      {row.errors.length > 0 && (
                        <ul className="mt-1 space-y-0.5 text-[11px] text-red-700">
                          {row.errors.map((e) => (
                            <li key={e}>{e}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.created}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.updated}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.skipped}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.deleted}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-semibold ${
                        row.failed > 0 ? "text-red-700" : "text-slate-500"
                      }`}
                    >
                      {row.failed}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Safety guidance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-xs font-bold tracking-wide text-slate-600 uppercase">
          Panduan Keamanan Backup
        </h3>
        <div className="mt-3 grid gap-4 text-xs text-slate-600 sm:grid-cols-3">
          <div>
            <p className="font-semibold text-slate-900">Simpan di Tempat Terpisah</p>
            <p className="mt-0.5 leading-relaxed">
              Unggah file backup JSON ke Google Drive atau penyimpanan lokal terenkripsi agar tetap aman jika perangkat bermasalah.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Backup Sebelum Perubahan Besar</p>
            <p className="mt-0.5 leading-relaxed">
              Lakukan backup rutin setiap minggu dan sebelum menghapus kelas, mengubah struktur kurikulum, atau mengimpor data baru.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Akses Khusus Admin</p>
            <p className="mt-0.5 leading-relaxed">
              Seluruh proses baca dan pemulihan tetap dilindungi aturan keamanan Firebase Firestore dan hanya bisa dijalankan oleh Admin terverifikasi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
