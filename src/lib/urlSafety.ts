const DANGEROUS_PROTOTYPE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Validates external clickable navigation URLs strictly to http: or https:.
 * Rejects javascript:, data:, vbscript:, file:, protocol-relative //, or control chars.
 */
export function isSafeHttpUrl(url?: string | null): boolean {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("//") || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Validates image/media src URLs: allows http(s), single-slash local paths,
 * and raster data URLs (jpeg/png/webp). Blocks svg+xml and javascript/vbscript.
 */
export function isSafeDisplayUrl(url?: string | null): boolean {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(trimmed)) return true;
  return isSafeHttpUrl(trimmed);
}

/**
 * Returns trimmed http(s) URL or empty string if unsafe/invalid.
 */
export function sanitizeHttpUrl(url?: unknown, maxLen = 500): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim().slice(0, maxLen);
  return isSafeHttpUrl(trimmed) ? trimmed : "";
}

/**
 * Returns trimmed media URL (http(s), /local, or safe raster data URL) or empty string if unsafe.
 */
export function sanitizeMediaUrl(url?: unknown, maxLen = 600000): string {
  if (typeof url !== "string") return "";
  const trimmed = url.trim().slice(0, maxLen);
  return isSafeDisplayUrl(trimmed) ? trimmed : "";
}

/**
 * Strips undefined values and prototype-pollution keys (__proto__, constructor, prototype)
 * recursively from plain objects and arrays.
 */
export function stripUnsafeDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUnsafeDeep(item)) as unknown as T;
  }
  if (
    value &&
    typeof value === "object" &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined && !DANGEROUS_PROTOTYPE_KEYS.has(k)) {
        out[k] = stripUnsafeDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Checks whether a key is safe against prototype pollution.
 */
export function isSafeObjectKey(key: string): boolean {
  return !DANGEROUS_PROTOTYPE_KEYS.has(key);
}

/**
 * Cryptographically strong alphanumeric suffix using Web Crypto API.
 */
export function csprngAlnum(length: number, alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"): string {
  const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  const bytes = new Uint8Array(length);
  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    cryptoObj.getRandomValues(bytes);
    let out = "";
    for (let i = 0; i < length; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }
  throw new Error("Secure random generator is unavailable in this environment.");
}
