import { useRef, useState, type ChangeEvent } from "react";
import { Image as ImageIcon, Loader2, Upload, X } from "lucide-react";
import { uploadAdminImage } from "../../lib/api";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  token: string;
  hint?: string;
  targetSize?: { width: number; height: number; fit?: "cover" | "contain" };
}

export function ImageUploadField({
  label,
  value,
  onChange,
  token,
  targetSize,
  hint,
}: ImageUploadFieldProps) {
  const isSquare = Boolean(targetSize && targetSize.width === targetSize.height);
  const resolvedHint =
    hint ??
    (targetSize
      ? `Otomatis disesuaikan ke ${targetSize.width} × ${targetSize.height} px (rasio ${
          isSquare ? "1:1" : `${targetSize.width}:${targetSize.height}`
        }). JPEG, PNG, atau WebP (maks. 5 MB), atau tempel URL gambar.`
      : "JPEG, PNG, atau WebP (maks. 5 MB), atau tempel URL gambar.");
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Format file tidak didukung. Gunakan JPEG, PNG, atau WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar melebihi batas 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
        reader.readAsDataURL(file);
      });
      const result = await uploadAdminImage(token, dataUrl, targetSize);
      onChange(result.url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah gambar."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">
        {label}
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${
            isSquare ? "h-24 w-24" : "h-24 w-32"
          }`}
        >
          {value ? (
            <img
              src={value}
              alt="Pratinjau gambar"
              className={`h-full w-full ${
                targetSize?.fit === "contain" ? "object-contain p-1" : "object-cover"
              }`}
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{uploading ? "Mengunggah..." : "Unggah Gambar"}</span>
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/assets/uploads/... atau https://..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none"
          />
          <p className="text-[11px] text-slate-500">{resolvedHint}</p>
          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
