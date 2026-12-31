import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  Timestamp,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { csprngAlnum } from "./urlSafety";

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const ADMIN_EMAIL = "aridevstudio@gmail.com";
export const ADMIN_EMAILS = [
  "aridevstudio@gmail.com",
  "annisafarikha91@gmail.com",
  "fitriapriantifauziah@gmail.com",
] as const;

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("the client is offline")
    ) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

void testConnection();

export function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === "string") return val;
  if (
    val &&
    typeof val === "object" &&
    "seconds" in val &&
    typeof (val as { seconds: unknown }).seconds === "number"
  ) {
    return new Date((val as { seconds: number }).seconds * 1000).toISOString();
  }
  return "";
}

export function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : csprngAlnum(16, "abcdefghijklmnopqrstuvwxyz0123456789");
  return `${prefix}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const email = user.email?.toLowerCase() ?? "";
  if ((ADMIN_EMAILS as readonly string[]).includes(email)) return true;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Compresses JPEG/PNG/WebP images client-side so they fit comfortably under Firestore's 1 MB document limit.
 */
export async function compressImageDataUrl(
  dataUrl: string,
  maxDimension = 1280,
  maxBytes = 420_000
): Promise<{ dataUrl: string; mime: "image/jpeg" | "image/webp" }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Berkas gambar tidak valid atau rusak."));
    image.src = dataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung pemrosesan gambar.");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.8;
  let out = canvas.toDataURL("image/jpeg", quality);
  while (out.length > maxBytes && quality > 0.35) {
    quality -= 0.1;
    out = canvas.toDataURL("image/jpeg", quality);
  }
  if (out.length > maxBytes) {
    const scale = 0.7;
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    out = canvas.toDataURL("image/jpeg", 0.65);
  }
  if (out.length > 850_000) {
    throw new Error("Ukuran gambar terlalu besar setelah dikompresi. Gunakan gambar lebih kecil.");
  }

  return { dataUrl: out, mime: "image/jpeg" };
}

/**
 * Resizes and crops (or letterbox-fits) an image to exact pixel dimensions (e.g. 1080x1080)
 * while compressing JPEG quality to fit safely inside Firestore document limits.
 */
export async function resizeImageToExactDataUrl(
  dataUrl: string,
  targetWidth: number,
  targetHeight: number,
  maxBytes = 420_000,
  fit: "cover" | "contain" = "cover"
): Promise<{ dataUrl: string; mime: "image/jpeg"; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Berkas gambar tidak valid atau rusak."));
    image.src = dataUrl;
  });

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const safeW = Math.max(1, Math.round(targetWidth));
  const safeH = Math.max(1, Math.round(targetHeight));

  const canvas = document.createElement("canvas");
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung pemrosesan gambar.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, safeW, safeH);

  if (fit === "contain") {
    const ratio = Math.min(safeW / srcW, safeH / srcH);
    const drawW = srcW * ratio;
    const drawH = srcH * ratio;
    const dx = (safeW - drawW) / 2;
    const dy = (safeH - drawH) / 2;
    ctx.drawImage(img, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
  } else {
    const srcRatio = srcW / srcH;
    const targetRatio = safeW / safeH;
    let cropW = srcW;
    let cropH = srcH;
    let sx = 0;
    let sy = 0;
    if (srcRatio > targetRatio) {
      cropW = srcH * targetRatio;
      sx = (srcW - cropW) / 2;
    } else if (srcRatio < targetRatio) {
      cropH = srcW / targetRatio;
      sy = (srcH - cropH) / 2;
    }
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, safeW, safeH);
  }

  let quality = 0.86;
  let out = canvas.toDataURL("image/jpeg", quality);
  while (out.length > maxBytes && quality > 0.25) {
    quality = Math.max(0.25, quality - 0.08);
    out = canvas.toDataURL("image/jpeg", quality);
  }

  if (out.length > 850_000) {
    throw new Error("Ukuran gambar terlalu besar setelah dikompresi. Gunakan gambar lebih sederhana.");
  }

  return { dataUrl: out, mime: "image/jpeg", width: safeW, height: safeH };
}
