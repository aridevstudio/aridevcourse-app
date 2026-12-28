import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Award,
  Check,
  Download,
  Eye,
  EyeOff,
  FileDown,
  ImagePlus,
  Pencil,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { CertificatePreviewModal } from "../belajar/CertificatePreviewModal";
import { formatReadableError } from "../../lib/api";
import {
  CERTIFICATE_ELEMENT_LABELS,
  CERTIFICATE_PLACEHOLDERS,
  DEFAULT_CERTIFICATE_TEMPLATE,
  compressBlankoImage,
  compressSignatureImage,
  createLayoutPreset,
  downloadCertificatePdf,
  downloadCertificatePng,
  fetchCertificateTemplate,
  fetchCurrentCounterSeq,
  fetchIssuedCertificates,
  formatCertificateNumber,
  renderCertificateToCanvas,
  saveCertificateTemplate,
  setCertificateCounterNextSeq,
  updateIssuedCertificate,
  type CertificateAlign,
  type CertificateDateFormat,
  type CertificateDateMode,
  type CertificateElementKey,
  type CertificateFontFamily,
  type CertificateResetPolicy,
  type CertificateTemplateConfig,
  type IssuedCertificateRecord,
} from "../../lib/certificateApi";

type StudioTab = "assets" | "numbering" | "texts" | "style";

const ELEMENT_ORDER: CertificateElementKey[] = [
  "certNumber",
  "studentName",
  "courseTitle",
  "issueDate",
  "signatureImage",
  "signerName",
  "signerTitle",
  "issuerName",
  "headingText",
  "subtitleText",
  "bodyPrefix",
];

function formatDateId(iso: string): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function CertificatesManager() {
  const [template, setTemplate] = useState<CertificateTemplateConfig>(
    DEFAULT_CERTIFICATE_TEMPLATE
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [studioTab, setStudioTab] = useState<StudioTab>("assets");
  const [selectedKey, setSelectedKey] = useState<CertificateElementKey>("studentName");
  const [draggingKey, setDraggingKey] = useState<CertificateElementKey | null>(null);
  const [showCenterGuide, setShowCenterGuide] = useState(false);

  // Sample data for live design preview
  const [sampleName, setSampleName] = useState("Budi Santoso");
  const [sampleCourse, setSampleCourse] = useState("Full-Stack Web Development");

  // Counter management
  const [counterId, setCounterId] = useState("");
  const [nextSeqInput, setNextSeqInput] = useState(1);
  const [savingCounter, setSavingCounter] = useState(false);

  // Upload refs & sizes
  const blankoInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [uploadingAsset, setUploadingAsset] = useState<"blanko" | "sig" | null>(null);

  // Issued certificates table
  const [issued, setIssued] = useState<IssuedCertificateRecord[]>([]);
  const [previewRecord, setPreviewRecord] = useState<IssuedCertificateRecord | null>(null);
  const [editRecord, setEditRecord] = useState<IssuedCertificateRecord | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editDate, setEditDate] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const effectivePreviewDate = useMemo(() => {
    if (template.dateMode === "custom" && template.customIssueDate) {
      const d = new Date(`${template.customIssueDate}T00:00:00`);
      if (!Number.isNaN(d.getTime())) return d;
    }
    return new Date();
  }, [template.dateMode, template.customIssueDate]);

  const sampleCertNumber = useMemo(
    () =>
      formatCertificateNumber(
        template,
        Math.max(1, nextSeqInput),
        sampleCourse,
        effectivePreviewDate
      ),
    [template, nextSeqInput, sampleCourse, effectivePreviewDate]
  );

  const previewData = useMemo(
    () => ({
      studentName: sampleName || "Nama Lengkap Siswa",
      courseTitle: sampleCourse || "Judul Kelas Video LMS",
      certificateCode: sampleCertNumber,
      completedAt:
        template.dateMode === "custom" && template.customIssueDate
          ? `${template.customIssueDate}T00:00:00.000Z`
          : new Date().toISOString(),
    }),
    [sampleName, sampleCourse, sampleCertNumber, template.dateMode, template.customIssueDate]
  );

  const templateSizeKb = useMemo(
    () => Math.round(JSON.stringify(template).length / 1024),
    [template]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tpl, certs] = await Promise.all([
        fetchCertificateTemplate(),
        fetchIssuedCertificates(),
      ]);
      setTemplate(tpl);
      setIssued(certs);
    } catch (err) {
      setError(formatReadableError(err, "Gagal memuat konfigurasi sertifikat."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Keep counter state in sync with resetPolicy & date
  useEffect(() => {
    let active = true;
    fetchCurrentCounterSeq(template.resetPolicy, effectivePreviewDate)
      .then((res) => {
        if (!active) return;
        setCounterId(res.counterId);
        setNextSeqInput(res.lastSeq + 1);
      })
      .catch(() => {
        // ignore counter fetch error on initial render
      });
    return () => {
      active = false;
    };
  }, [template.resetPolicy, effectivePreviewDate]);

  // Re-render live canvas preview
  useEffect(() => {
    if (loading || !canvasRef.current) return;
    void renderCertificateToCanvas(canvasRef.current, template, previewData, {
      highlightKey: selectedKey,
      showCenterGuide,
    });
  }, [loading, template, previewData, selectedKey, showCenterGuide]);

  function notify(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice((c) => (c === msg ? null : c)), 4000);
  }

  function updateElement(
    key: CertificateElementKey,
    patch: Partial<CertificateTemplateConfig["elements"][CertificateElementKey]>
  ) {
    setTemplate((prev) => ({
      ...prev,
      elements: {
        ...prev.elements,
        [key]: { ...prev.elements[key], ...patch },
      },
    }));
  }

  async function handleBlankoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset("blanko");
    setError(null);
    try {
      const res = await compressBlankoImage(file);
      setTemplate((prev) => ({
        ...prev,
        blankoDataUrl: res.dataUrl,
        canvasWidth: res.width,
        canvasHeight: res.height,
      }));
      notify(`Blanko diunggah (${res.width}x${res.height}px, ~${res.sizeKb} KB). Klik "Simpan Template" untuk menerapkan.`);
    } catch (err) {
      setError(formatReadableError(err, "Gagal memproses gambar blanko."));
    } finally {
      setUploadingAsset(null);
      if (blankoInputRef.current) blankoInputRef.current.value = "";
    }
  }

  async function handleSignatureUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset("sig");
    setError(null);
    try {
      const res = await compressSignatureImage(file);
      setTemplate((prev) => ({
        ...prev,
        signatureDataUrl: res.dataUrl,
      }));
      updateElement("signatureImage", { visible: true });
      notify(`Tanda tangan diunggah (~${res.sizeKb} KB). Klik "Simpan Template" untuk menerapkan.`);
    } catch (err) {
      setError(formatReadableError(err, "Gagal memproses gambar tanda tangan."));
    } finally {
      setUploadingAsset(null);
      if (sigInputRef.current) sigInputRef.current.value = "";
    }
  }

  async function handleSaveTemplate() {
    setSaving(true);
    setError(null);
    try {
      await saveCertificateTemplate(template);
      notify("Template sertifikat otomatis berhasil disimpan ke Firebase Firestore.");
    } catch (err) {
      setError(formatReadableError(err, "Gagal menyimpan template sertifikat."));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCounter() {
    setSavingCounter(true);
    setError(null);
    try {
      const res = await setCertificateCounterNextSeq(
        template.resetPolicy,
        nextSeqInput,
        effectivePreviewDate
      );
      setCounterId(res.counterId);
      setNextSeqInput(res.lastSeq + 1);
      notify(
        `Urutan sertifikat berikutnya diatur ke #${String(res.lastSeq + 1).padStart(
          template.seqDigits,
          "0"
        )}.`
      );
    } catch (err) {
      setError(formatReadableError(err, "Gagal memperbarui urutan nomor sertifikat."));
    } finally {
      setSavingCounter(false);
    }
  }

  // Interactive drag-and-drop directly on canvas
  function getPointerPct(e: PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  }

  function handleCanvasPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    const pt = getPointerPct(e);
    if (!pt) return;

    // Pick closest visible element within reasonable hit radius
    let bestKey: CertificateElementKey | null = null;
    let bestDist = 11;
    for (const key of ELEMENT_ORDER) {
      const el = template.elements[key];
      if (!el.visible) continue;
      const dx = pt.x - el.x;
      const dy = pt.y - el.y;
      const dist = Math.hypot(dx * 0.7, dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }

    const targetKey = bestKey ?? selectedKey;
    setSelectedKey(targetKey);
    if (bestKey) {
      setDraggingKey(bestKey);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }

  function handleCanvasPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (!draggingKey) return;
    const pt = getPointerPct(e);
    if (!pt) return;
    // Magnetic snap to exact horizontal center (50%)
    const snappedX = Math.abs(pt.x - 50) < 1.8 ? 50 : Number(pt.x.toFixed(1));
    const snappedY = Number(pt.y.toFixed(1));
    setShowCenterGuide(snappedX === 50);
    updateElement(draggingKey, { x: snappedX, y: snappedY });
  }

  function handleCanvasPointerUp() {
    setDraggingKey(null);
    setShowCenterGuide(false);
  }

  function openEditIssued(row: IssuedCertificateRecord) {
    setEditRecord(row);
    setEditCode(row.certificateCode);
    setEditDate(row.completedAt ? row.completedAt.slice(0, 10) : new Date().toISOString().slice(0, 10));
  }

  async function handleSaveIssuedEdit() {
    if (!editRecord || !editCode.trim()) return;
    setSavingEdit(true);
    setError(null);
    try {
      await updateIssuedCertificate(editRecord.enrollmentId, {
        certificateCode: editCode.trim(),
        completedAt: editDate ? `${editDate}T00:00:00.000Z` : editRecord.completedAt,
      });
      notify(`Sertifikat ${editRecord.studentName} berhasil diperbarui.`);
      setEditRecord(null);
      const certs = await fetchIssuedCertificates();
      setIssued(certs);
    } catch (err) {
      setError(formatReadableError(err, "Gagal memperbarui data sertifikat."));
    } finally {
      setSavingEdit(false);
    }
  }

  const activeEl = template.elements[selectedKey];

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sertifikat Otomatis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cukup upload gambar blanko dan tanda tangan. Nama siswa, judul kelas, bulan, dan nomor urut sertifikat otomatis terisi saat siswa menyelesaikan 100% kelas video LMS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void downloadCertificatePng(template, previewData)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Test PNG</span>
          </button>
          <button
            type="button"
            onClick={() => void downloadCertificatePdf(template, previewData)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>Test PDF</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveTemplate()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "Menyimpan..." : "Simpan Template"}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900"
        >
          <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Designer Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* LIVE INTERACTIVE CANVAS */}
        <div className="space-y-3 xl:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                Pratinjau Langsung (geser elemen langsung di atas blanko)
              </span>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                Ukuran template: {templateSizeKb} KB / 900 KB
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2">
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className="h-auto w-full cursor-move touch-none rounded-lg bg-white shadow-sm"
              />
            </div>

            {/* Quick sample tester inputs */}
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={sampleName}
                onChange={(e) => setSampleName(e.target.value)}
                placeholder="Contoh nama siswa"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
              />
              <input
                type="text"
                value={sampleCourse}
                onChange={(e) => setSampleCourse(e.target.value)}
                placeholder="Contoh judul kelas"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
              />
            </div>
          </div>

          {/* Element Quick Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {ELEMENT_ORDER.map((key) => {
              const el = template.elements[key];
              const isActive = selectedKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedKey(key);
                    setStudioTab("style");
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "border-brand-700 bg-brand-700 text-white"
                      : el.visible
                      ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      : "border-slate-200 bg-slate-100 text-slate-400"
                  }`}
                >
                  {el.visible ? (
                    <Eye className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{CERTIFICATE_ELEMENT_LABELS[key]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTROL PANEL */}
        <div className="rounded-2xl border border-slate-200 bg-white xl:col-span-5">
          {/* Sub-tabs */}
          <div className="grid grid-cols-4 border-b border-slate-200 text-[11px] font-bold">
            {[
              { id: "assets" as StudioTab, label: "Blanko & TTD" },
              { id: "numbering" as StudioTab, label: "No. & Bulan" },
              { id: "texts" as StudioTab, label: "Teks & TTD" },
              { id: "style" as StudioTab, label: "Posisi & Gaya" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStudioTab(t.id)}
                className={`px-2 py-3 transition-colors ${
                  studioTab === t.id
                    ? "border-b-2 border-brand-700 bg-brand-50/40 text-brand-800"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-5 p-5 text-xs">
            {/* TAB 1: BLANKO & TTD */}
            {studioTab === "assets" && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900">1. Upload Blanko Sertifikat</p>
                    {template.blankoDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setTemplate((prev) => ({
                            ...prev,
                            blankoDataUrl: "",
                            canvasWidth: 1600,
                            canvasHeight: 1131,
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Pakai Desain Bawaan</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Disarankan A4 Landscape (PNG/JPG/WEBP). Sistem otomatis mengoptimalkan ukuran agar cepat dimuat siswa.
                  </p>
                  <input
                    ref={blankoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBlankoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingAsset === "blanko"}
                    onClick={() => blankoInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 font-semibold text-slate-800 hover:border-brand-500 hover:bg-brand-50/40"
                  >
                    <ImagePlus className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <span>
                      {uploadingAsset === "blanko"
                        ? "Mengoptimalkan blanko..."
                        : template.blankoDataUrl
                        ? "Ganti Gambar Blanko"
                        : "Upload Gambar Blanko"}
                    </span>
                  </button>
                </div>

                <div className="space-y-2.5 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900">2. Upload Tanda Tangan (TTD)</p>
                    {template.signatureDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setTemplate((prev) => ({ ...prev, signatureDataUrl: "" }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Hapus TTD</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Gunakan gambar PNG transparan agar tanda tangan menyatu rapi di atas blanko.
                  </p>
                  <input
                    ref={sigInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleSignatureUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingAsset === "sig"}
                    onClick={() => sigInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 font-semibold text-slate-800 hover:border-brand-500 hover:bg-brand-50/40"
                  >
                    <ImagePlus className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <span>
                      {uploadingAsset === "sig"
                        ? "Memproses tanda tangan..."
                        : template.signatureDataUrl
                        ? "Ganti Gambar TTD"
                        : "Upload Gambar Tanda Tangan"}
                    </span>
                  </button>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <p className="font-bold text-slate-900">Preset Tata Letak Cepat</p>
                  <div className="grid gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTemplate((prev) => ({
                          ...prev,
                          elements: createLayoutPreset("dynamic_only"),
                        }))
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:border-brand-400 hover:bg-brand-50/50"
                    >
                      <p className="font-semibold text-slate-900">
                        Blanko Sudah Ada Judul (Hanya Data Dinamis)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Menyembunyikan judul/subjudul dan hanya menempelkan nomor, nama siswa, kelas, tanggal, dan TTD.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTemplate((prev) => ({
                          ...prev,
                          elements: createLayoutPreset("full"),
                        }))
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:border-brand-400 hover:bg-brand-50/50"
                    >
                      <p className="font-semibold text-slate-900">
                        Blanko Polos (Lengkap dengan Judul)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Menampilkan seluruh elemen judul, subjudul, nomor, nama, kelas, tanggal, dan TTD.
                      </p>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: NUMBERING & MONTH */}
            {studioTab === "numbering" && (
              <>
                <div className="rounded-xl border border-brand-200 bg-brand-50 p-3">
                  <p className="text-[11px] font-semibold text-brand-800">
                    Contoh Nomor Sertifikat Berikutnya
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-brand-950">
                    {sampleCertNumber}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Format Nomor Sertifikat Otomatis
                  </label>
                  <input
                    type="text"
                    value={template.numberPattern}
                    onChange={(e) =>
                      setTemplate((prev) => ({ ...prev, numberPattern: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                  <div className="mt-2 flex flex-wrap gap-1">
                    {CERTIFICATE_PLACEHOLDERS.map((p) => (
                      <button
                        key={p.token}
                        type="button"
                        onClick={() =>
                          setTemplate((prev) => ({
                            ...prev,
                            numberPattern: `${prev.numberPattern}${p.token}`,
                          }))
                        }
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                        title={p.label}
                      >
                        +{p.token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Digit Urutan
                    </label>
                    <select
                      value={template.seqDigits}
                      onChange={(e) =>
                        setTemplate((prev) => ({
                          ...prev,
                          seqDigits: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {[2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} digit ({String(1).padStart(n, "0")})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Reset Urutan
                    </label>
                    <select
                      value={template.resetPolicy}
                      onChange={(e) =>
                        setTemplate((prev) => ({
                          ...prev,
                          resetPolicy: e.target.value as CertificateResetPolicy,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="monthly">Setiap Bulan</option>
                      <option value="yearly">Setiap Tahun</option>
                      <option value="never">Tidak Pernah (Berlanjut)</option>
                    </select>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="block font-semibold text-slate-800">
                    Nomor Urut Berikutnya (Counter: {counterId || "-"})
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Ubah angka ini jika Anda ingin melanjutkan nomor dari sertifikat offline sebelumnya.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={nextSeqInput}
                      onChange={(e) => setNextSeqInput(Math.max(1, Number(e.target.value) || 1))}
                      className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingCounter}
                      onClick={() => void handleSaveCounter()}
                      className="rounded-lg bg-brand-950 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-900 disabled:opacity-60"
                    >
                      {savingCounter ? "Menyimpan..." : "Terapkan Urutan"}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Kota Penerbitan
                    </label>
                    <input
                      type="text"
                      value={template.city}
                      onChange={(e) =>
                        setTemplate((prev) => ({ ...prev, city: e.target.value }))
                      }
                      placeholder="Sukabumi"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Sumber Bulan / Tanggal
                      </label>
                      <select
                        value={template.dateMode}
                        onChange={(e) =>
                          setTemplate((prev) => ({
                            ...prev,
                            dateMode: e.target.value as CertificateDateMode,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="completion">Tanggal Lulus Otomatis</option>
                        <option value="custom">Bulan / Tanggal Tetap</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Format Tanggal
                      </label>
                      <select
                        value={template.dateFormat}
                        onChange={(e) =>
                          setTemplate((prev) => ({
                            ...prev,
                            dateFormat: e.target.value as CertificateDateFormat,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="id_full">28 Desember 2026</option>
                        <option value="id_month_year">Desember 2026</option>
                        <option value="roman">28 / XII / 2026</option>
                      </select>
                    </div>
                  </div>

                  {template.dateMode === "custom" && (
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Pilih Bulan &amp; Tanggal Tetap
                      </label>
                      <input
                        type="date"
                        value={template.customIssueDate}
                        onChange={(e) =>
                          setTemplate((prev) => ({
                            ...prev,
                            customIssueDate: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 3: TEXTS & SIGNER */}
            {studioTab === "texts" && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Nama Penandatangan
                  </label>
                  <input
                    type="text"
                    value={template.signerName}
                    onChange={(e) =>
                      setTemplate((prev) => ({ ...prev, signerName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Jabatan Penandatangan
                  </label>
                  <input
                    type="text"
                    value={template.signerTitle}
                    onChange={(e) =>
                      setTemplate((prev) => ({ ...prev, signerTitle: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Nama Lembaga
                    </label>
                    <input
                      type="text"
                      value={template.issuerName}
                      onChange={(e) =>
                        setTemplate((prev) => ({ ...prev, issuerName: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Judul Sertifikat
                    </label>
                    <input
                      type="text"
                      value={template.headingText}
                      onChange={(e) =>
                        setTemplate((prev) => ({ ...prev, headingText: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Teks Pengantar (di atas nama)
                    </label>
                    <input
                      type="text"
                      value={template.subtitleText}
                      onChange={(e) =>
                        setTemplate((prev) => ({ ...prev, subtitleText: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Keterangan (di atas judul kelas)
                    </label>
                    <textarea
                      rows={2}
                      value={template.bodyPrefix}
                      onChange={(e) =>
                        setTemplate((prev) => ({ ...prev, bodyPrefix: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: POSITION & STYLE */}
            {studioTab === "style" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={selectedKey}
                    onChange={(e) =>
                      setSelectedKey(e.target.value as CertificateElementKey)
                    }
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-semibold text-slate-900"
                  >
                    {ELEMENT_ORDER.map((k) => (
                      <option key={k} value={k}>
                        {CERTIFICATE_ELEMENT_LABELS[k]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => updateElement(selectedKey, { visible: !activeEl.visible })}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                      activeEl.visible
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-300 bg-slate-100 text-slate-600"
                    }`}
                  >
                    {activeEl.visible ? "Tampil" : "Sembunyi"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="font-semibold text-slate-700">Posisi X (%)</span>
                      <span className="font-mono tabular-nums">{activeEl.x}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={0.5}
                      value={activeEl.x}
                      onChange={(e) =>
                        updateElement(selectedKey, { x: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="font-semibold text-slate-700">Posisi Y (%)</span>
                      <span className="font-mono tabular-nums">{activeEl.y}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={0.5}
                      value={activeEl.y}
                      onChange={(e) =>
                        updateElement(selectedKey, { y: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateElement(selectedKey, { x: 50 })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Tengahkan Horizontal (X = 50%)
                </button>

                {selectedKey === "signatureImage" ? (
                  <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">Lebar TTD (%)</span>
                        <span className="font-mono tabular-nums">
                          {activeEl.maxWidthPct ?? 18}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={45}
                        step={1}
                        value={activeEl.maxWidthPct ?? 18}
                        onChange={(e) =>
                          updateElement(selectedKey, {
                            maxWidthPct: Number(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">Tinggi TTD (%)</span>
                        <span className="font-mono tabular-nums">
                          {activeEl.heightPct ?? 11}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={28}
                        step={1}
                        value={activeEl.heightPct ?? 11}
                        onChange={(e) =>
                          updateElement(selectedKey, {
                            heightPct: Number(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="mb-1 flex justify-between text-[11px]">
                          <span className="font-semibold text-slate-700">Ukuran Font</span>
                          <span className="font-mono tabular-nums">{activeEl.fontSize}px</span>
                        </div>
                        <input
                          type="range"
                          min={12}
                          max={96}
                          step={1}
                          value={activeEl.fontSize}
                          onChange={(e) =>
                            updateElement(selectedKey, {
                              fontSize: Number(e.target.value),
                            })
                          }
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Warna Teks
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={activeEl.color}
                            onChange={(e) =>
                              updateElement(selectedKey, { color: e.target.value })
                            }
                            className="h-8 w-10 cursor-pointer rounded border border-slate-200"
                          />
                          <input
                            type="text"
                            value={activeEl.color}
                            onChange={(e) =>
                              updateElement(selectedKey, { color: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono text-[11px]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Jenis Font
                        </label>
                        <select
                          value={activeEl.fontFamily}
                          onChange={(e) =>
                            updateElement(selectedKey, {
                              fontFamily: e.target.value as CertificateFontFamily,
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="sans">Sans-Serif (Modern)</option>
                          <option value="serif">Serif (Klasik / Formal)</option>
                          <option value="mono">Monospace (Nomor)</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Perataan
                        </label>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: "left", icon: AlignLeft },
                              { id: "center", icon: AlignCenter },
                              { id: "right", icon: AlignRight },
                            ] as { id: CertificateAlign; icon: typeof AlignLeft }[]
                          ).map(({ id, icon: Icon }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => updateElement(selectedKey, { align: id })}
                              className={`flex items-center justify-center rounded-lg border py-1.5 ${
                                activeEl.align === id
                                  ? "border-brand-700 bg-brand-700 text-white"
                                  : "border-slate-200 bg-white text-slate-700"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateElement(selectedKey, { bold: !activeEl.bold })}
                        className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                          activeEl.bold
                            ? "border-brand-700 bg-brand-700 text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        Tebal (Bold)
                      </button>
                      <button
                        type="button"
                        onClick={() => updateElement(selectedKey, { italic: !activeEl.italic })}
                        className={`flex-1 rounded-lg border py-1.5 text-xs italic ${
                          activeEl.italic
                            ? "border-brand-700 bg-brand-700 text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        Miring (Italic)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ISSUED CERTIFICATES TABLE */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-brand-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Daftar Sertifikat Terbit ({issued.length})
              </h2>
              <p className="text-xs text-slate-500">
                Siswa yang menyelesaikan 100% materi kelas video otomatis mendapatkan sertifikat dengan nomor urut sesuai format di atas.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600 uppercase">
                <th className="px-4 py-3">No. Sertifikat</th>
                <th className="px-4 py-3">Siswa</th>
                <th className="px-4 py-3">Kelas LMS</th>
                <th className="px-4 py-3">Tgl Lulus</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {issued.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    Belum ada sertifikat yang diterbitkan. Sertifikat otomatis muncul setelah siswa menyelesaikan 100% materi kelas video.
                  </td>
                </tr>
              ) : (
                issued.map((row) => (
                  <tr key={row.enrollmentId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-brand-900">
                      {row.certificateCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{row.studentName}</p>
                      <p className="text-[11px] text-slate-500">{row.studentEmail}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {row.courseTitle}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600">
                      {formatDateId(row.completedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewRecord(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Lihat / Unduh</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditIssued(row)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ubah</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview issued certificate with current admin template */}
      {previewRecord && (
        <CertificatePreviewModal
          templateOverride={template}
          data={{
            studentName: previewRecord.studentName,
            courseTitle: previewRecord.courseTitle,
            certificateCode: previewRecord.certificateCode,
            completedAt: previewRecord.completedAt,
          }}
          onClose={() => setPreviewRecord(null)}
        />
      )}

      {/* Manual edit modal for issued certificate number/date */}
      {editRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          onClick={() => setEditRecord(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Ubah nomor sertifikat"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Ubah Data Sertifikat
                </h3>
                <p className="text-xs text-slate-500">
                  {editRecord.studentName} · {editRecord.courseTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditRecord(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nomor Sertifikat
                </label>
                <input
                  type="text"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal Kelulusan / Terbit
                </label>
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditRecord(null)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingEdit || !editCode.trim()}
                onClick={() => void handleSaveIssuedEdit()}
                className="rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
              >
                {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
