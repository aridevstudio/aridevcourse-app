import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import QRCode from "qrcode";
import type { EventItem } from "../types/event";
import { ApiError } from "./api";
import {
  OperationType,
  auth,
  compressImageDataUrl,
  db,
  handleFirestoreError,
  toIsoString,
} from "./firebaseDb";
import { csprngAlnum, isSafeHttpUrl, sanitizeHttpUrl } from "./urlSafety";

export type EventTicketStatus =
  | "menunggu_pembayaran"
  | "menunggu_verifikasi"
  | "dikonfirmasi"
  | "ditolak";

export interface EventMeetingAccess {
  eventId: string;
  meetingPlatform: string;
  meetingUrl: string;
  meetingPasscode: string;
  accessInstructions: string;
  googleMapsUrl?: string;
  updatedAt: string;
}

export interface EventTicketItem {
  id: string;
  ticketCode: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  eventFormat: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  amount: number;
  paymentMethod: string;
  senderName: string;
  senderBank: string;
  transferDate: string;
  notes: string;
  hasProof: boolean;
  proofMime: string;
  proofOriginalName: string;
  status: EventTicketStatus;
  rejectionReason: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  checkedInAt: string | null;
  checkedInBy: string | null;
  createdAt: string;
  updatedAt: string;
}

function requireSignedInUser() {
  const user = auth.currentUser;
  if (!user || !user.uid) {
    throw new ApiError("Silakan masuk dengan akun Google terlebih dahulu.", 401);
  }
  return user;
}

function generateTicketCode(): string {
  return `EVT-${csprngAlnum(6)}`;
}

function serializeTicket(id: string, raw: Record<string, unknown>): EventTicketItem {
  return {
    id,
    ticketCode: String(raw.ticketCode ?? ""),
    eventId: String(raw.eventId ?? ""),
    eventSlug: String(raw.eventSlug ?? ""),
    eventTitle: String(raw.eventTitle ?? "Event Tekunara"),
    eventFormat: String(raw.eventFormat ?? "Online"),
    eventDate: String(raw.eventDate ?? ""),
    eventTime: String(raw.eventTime ?? ""),
    eventLocation: String(raw.eventLocation ?? ""),
    studentId: String(raw.studentId ?? ""),
    studentName: String(raw.studentName ?? "Peserta"),
    studentEmail: String(raw.studentEmail ?? ""),
    studentPhone: String(raw.studentPhone ?? ""),
    amount: Number(raw.amount ?? 0),
    paymentMethod: String(raw.paymentMethod ?? ""),
    senderName: String(raw.senderName ?? ""),
    senderBank: String(raw.senderBank ?? ""),
    transferDate: String(raw.transferDate ?? ""),
    notes: String(raw.notes ?? ""),
    hasProof: Boolean(raw.hasProof),
    proofMime: String(raw.proofMime ?? ""),
    proofOriginalName: String(raw.proofOriginalName ?? ""),
    status: (String(raw.status ?? "menunggu_pembayaran") as EventTicketStatus),
    rejectionReason: String(raw.rejectionReason ?? ""),
    reviewedBy: (raw.reviewedBy as string | null) ?? null,
    reviewedAt: (raw.reviewedAt as string | null) ?? null,
    checkedInAt: (raw.checkedInAt as string | null) ?? null,
    checkedInBy: (raw.checkedInBy as string | null) ?? null,
    createdAt: toIsoString(raw.createdAt),
    updatedAt: toIsoString(raw.updatedAt),
  };
}

export function getEventTicketPriceValue(event: Pick<EventItem, "ticketPrice">): number {
  return typeof event.ticketPrice === "number" && Number.isFinite(event.ticketPrice) && event.ticketPrice > 0
    ? Math.round(event.ticketPrice)
    : 0;
}

export async function createOrGetEventTicket(
  event: EventItem,
  participantInfo?: { fullName?: string; phone?: string }
): Promise<{ ticket: EventTicketItem; created: boolean }> {
  const user = requireSignedInUser();
  const ticketId = `${user.uid}__${event.id}`;
  const ticketRef = doc(db, "event_tickets", ticketId);

  try {
    const existingSnap = await getDoc(ticketRef);
    if (existingSnap.exists()) {
      return {
        ticket: serializeTicket(existingSnap.id, existingSnap.data() as Record<string, unknown>),
        created: false,
      };
    }

    if (event.status !== "open" || !event.isPublished) {
      throw new ApiError("Pendaftaran tiket untuk event ini sedang tidak dibuka.", 400);
    }

    const studentRef = doc(db, "belajar_students", user.uid);
    const studentSnap = await getDoc(studentRef);
    if (!studentSnap.exists()) {
      await setDoc(studentRef, {
        id: user.uid,
        fullName: (participantInfo?.fullName || user.displayName || "Peserta Tekunara").trim().slice(0, 160),
        email: (user.email || "").toLowerCase().slice(0, 200),
        phone: (participantInfo?.phone || "").trim().slice(0, 40),
        avatarUrl: sanitizeHttpUrl(user.photoURL, 600),
        authProvider: "google",
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (studentSnap.data()?.isActive === false) {
      throw new ApiError("Akun Anda sedang dinonaktifkan oleh admin.", 403);
    }

    const studentData = studentSnap.exists() ? studentSnap.data() : {};
    const finalName = (
      participantInfo?.fullName ||
      String(studentData.fullName ?? "") ||
      user.displayName ||
      "Peserta Tekunara"
    )
      .trim()
      .slice(0, 160);
    const finalPhone = (participantInfo?.phone || String(studentData.phone ?? "")).trim().slice(0, 40);
    const finalEmail = (String(studentData.email ?? "") || user.email || "").toLowerCase().slice(0, 200);

    const amount = getEventTicketPriceValue(event);
    const eventTime =
      event.startTime && event.endTime ? `${event.startTime} – ${event.endTime} WIB` : event.startTime || "";

    const payload = {
      id: ticketId,
      ticketCode: generateTicketCode(),
      eventId: event.id,
      eventSlug: event.slug.slice(0, 140),
      eventTitle: event.title.slice(0, 200),
      eventFormat: event.format.slice(0, 40),
      eventDate: event.eventDate.slice(0, 60),
      eventTime: eventTime.slice(0, 60),
      eventLocation: event.location.slice(0, 200),
      studentId: user.uid,
      studentName: finalName.length >= 2 ? finalName : "Peserta Tekunara",
      studentEmail: finalEmail,
      studentPhone: finalPhone,
      amount,
      paymentMethod: amount === 0 ? "Tiket Gratis" : "Transfer Bank",
      senderName: "",
      senderBank: "",
      transferDate: "",
      notes: "",
      hasProof: false,
      proofMime: "",
      proofOriginalName: "",
      status: (amount === 0 ? "dikonfirmasi" : "menunggu_pembayaran") as EventTicketStatus,
      rejectionReason: "",
      reviewedBy: null,
      reviewedAt: null,
      checkedInAt: null,
      checkedInBy: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ticketRef, payload);
    const saved = await getDoc(ticketRef);
    return {
      ticket: serializeTicket(saved.id, (saved.data() ?? payload) as Record<string, unknown>),
      created: true,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.CREATE, `event_tickets/${ticketId}`);
  }
}

export async function fetchMyEventTicket(eventId: string): Promise<EventTicketItem | null> {
  const user = auth.currentUser;
  if (!user || !user.uid) return null;
  const ticketId = `${user.uid}__${eventId}`;
  try {
    const snap = await getDoc(doc(db, "event_tickets", ticketId));
    if (!snap.exists()) return null;
    return serializeTicket(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `event_tickets/${ticketId}`);
  }
}

export async function fetchMyEventTickets(): Promise<EventTicketItem[]> {
  const user = auth.currentUser;
  if (!user || !user.uid) return [];
  try {
    const snap = await getDocs(
      query(collection(db, "event_tickets"), where("studentId", "==", user.uid), limit(100))
    );
    return snap.docs
      .map((d) => serializeTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "event_tickets");
  }
}

export async function uploadEventTicketProof(
  ticketId: string,
  payload: {
    studentName?: string;
    studentPhone?: string;
    paymentMethod: string;
    senderName: string;
    senderBank: string;
    transferDate: string;
    notes: string;
    fileName: string;
    dataUrl: string;
  }
): Promise<{ ticket: EventTicketItem; message: string }> {
  const user = requireSignedInUser();
  let finalDataUrl = payload.dataUrl;
  let finalMime: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

  if (/^data:image\/(jpeg|png|webp);base64,/i.test(payload.dataUrl)) {
    const compressed = await compressImageDataUrl(payload.dataUrl, 1200, 420_000);
    finalDataUrl = compressed.dataUrl;
    finalMime = compressed.mime;
  } else if (/^data:application\/pdf;base64,/i.test(payload.dataUrl)) {
    if (payload.dataUrl.length > 820_000) {
      throw new ApiError(
        "Ukuran berkas PDF melebihi batas (maks. ~600 KB). Unggah foto atau tangkapan layar JPG/PNG.",
        400
      );
    }
    finalMime = "application/pdf";
  } else {
    throw new ApiError(
      "Format bukti transfer tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.",
      400
    );
  }

  try {
    const ticketRef = doc(db, "event_tickets", ticketId);
    const snap = await getDoc(ticketRef);
    if (!snap.exists()) {
      throw new ApiError("Data tiket event tidak ditemukan.", 404);
    }
    const existing = snap.data() as Record<string, unknown>;
    const updatedName = (payload.studentName?.trim() || String(existing.studentName ?? "Peserta")).slice(0, 160);
    const updatedPhone = (payload.studentPhone !== undefined ? payload.studentPhone.trim() : String(existing.studentPhone ?? "")).slice(0, 40);

    const batch = writeBatch(db);
    batch.set(doc(db, "event_ticket_proofs", ticketId), {
      ticketId,
      studentId: user.uid,
      mime: finalMime,
      originalName: (payload.fileName || "bukti-tiket").slice(0, 200) || "bukti-tiket",
      dataUrl: finalDataUrl,
      updatedAt: serverTimestamp(),
    });
    batch.update(ticketRef, {
      studentName: updatedName.length >= 2 ? updatedName : "Peserta",
      studentPhone: updatedPhone,
      paymentMethod: (payload.paymentMethod || "Transfer Bank").slice(0, 80),
      senderName: payload.senderName.trim().slice(0, 160),
      senderBank: payload.senderBank.trim().slice(0, 100),
      transferDate: payload.transferDate.trim().slice(0, 40),
      notes: payload.notes.trim().slice(0, 1000),
      hasProof: true,
      proofMime: finalMime,
      proofOriginalName: (payload.fileName || "bukti-tiket").slice(0, 200),
      status: "menunggu_verifikasi",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const updatedSnap = await getDoc(ticketRef);
    return {
      ticket: serializeTicket(updatedSnap.id, (updatedSnap.data() ?? {}) as Record<string, unknown>),
      message: "Bukti pembayaran tiket berhasil dikirim. Menunggu verifikasi admin.",
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `event_tickets/${ticketId}`);
  }
}

export async function fetchUnlockedEventMeetingAccess(
  eventId: string
): Promise<EventMeetingAccess | null> {
  if (!auth.currentUser) return null;
  try {
    const snap = await getDoc(doc(db, "event_meeting_access", eventId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      eventId,
      meetingPlatform: String(raw.meetingPlatform ?? "Zoom"),
      meetingUrl: String(raw.meetingUrl ?? ""),
      meetingPasscode: String(raw.meetingPasscode ?? ""),
      accessInstructions: String(raw.accessInstructions ?? ""),
      googleMapsUrl: String(raw.googleMapsUrl ?? ""),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch {
    // Expected if ticket not yet confirmed or access document not configured yet
    return null;
  }
}

export async function fetchAuthorizedEventTicketProofBlob(
  ticketId: string
): Promise<{ objectUrl: string; mime: string }> {
  try {
    const snap = await getDoc(doc(db, "event_ticket_proofs", ticketId));
    if (!snap.exists()) {
      throw new ApiError("Bukti pembayaran tiket tidak ditemukan.", 404);
    }
    const data = snap.data() as Record<string, unknown>;
    const dataUrl = String(data.dataUrl ?? "");
    const mime = String(data.mime ?? "image/jpeg");
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return {
      objectUrl: URL.createObjectURL(blob),
      mime,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.GET, `event_ticket_proofs/${ticketId}`);
  }
}

// ---- Admin Event Ticketing & Check-In APIs ----
export async function fetchAdminEventMeetingAccess(
  eventId: string
): Promise<EventMeetingAccess | null> {
  try {
    const snap = await getDoc(doc(db, "event_meeting_access", eventId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      eventId,
      meetingPlatform: String(raw.meetingPlatform ?? "Zoom"),
      meetingUrl: String(raw.meetingUrl ?? ""),
      meetingPasscode: String(raw.meetingPasscode ?? ""),
      accessInstructions: String(raw.accessInstructions ?? ""),
      googleMapsUrl: String(raw.googleMapsUrl ?? ""),
      updatedAt: toIsoString(raw.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `event_meeting_access/${eventId}`);
  }
}

export async function saveAdminEventMeetingAccess(
  eventId: string,
  payload: {
    meetingPlatform: string;
    meetingUrl: string;
    meetingPasscode: string;
    accessInstructions: string;
    googleMapsUrl?: string;
  }
): Promise<void> {
  const rawMeetingUrl = payload.meetingUrl.trim();
  const rawMapsUrl = (payload.googleMapsUrl ?? "").trim();

  if (rawMeetingUrl && !isSafeHttpUrl(rawMeetingUrl)) {
    throw new ApiError("Link meeting harus berupa URL http:// atau https:// yang valid.", 400);
  }
  if (rawMapsUrl && !isSafeHttpUrl(rawMapsUrl)) {
    throw new ApiError("Link Google Maps harus berupa URL http:// atau https:// yang valid.", 400);
  }

  try {
    await setDoc(doc(db, "event_meeting_access", eventId), {
      eventId,
      meetingPlatform: payload.meetingPlatform.trim().slice(0, 40),
      meetingUrl: rawMeetingUrl.slice(0, 500),
      meetingPasscode: payload.meetingPasscode.trim().slice(0, 100),
      accessInstructions: payload.accessInstructions.trim().slice(0, 1000),
      googleMapsUrl: rawMapsUrl.slice(0, 800),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `event_meeting_access/${eventId}`);
  }
}

export async function fetchAdminEventTickets(eventId?: string): Promise<EventTicketItem[]> {
  try {
    const q = eventId
      ? query(collection(db, "event_tickets"), where("eventId", "==", eventId), limit(300))
      : query(collection(db, "event_tickets"), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => serializeTicket(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "event_tickets");
  }
}

export async function reviewAdminEventTicket(
  ticketId: string,
  action: "approve" | "reject",
  rejectionReason = ""
): Promise<EventTicketItem> {
  const user = requireSignedInUser();
  try {
    const ref = doc(db, "event_tickets", ticketId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new ApiError("Tiket event tidak ditemukan.", 404);

    if (action === "reject" && !rejectionReason.trim()) {
      throw new ApiError("Masukkan alasan penolakan pembayaran tiket.", 400);
    }

    const nowIso = new Date().toISOString();
    await updateDoc(ref, {
      status: action === "approve" ? "dikonfirmasi" : "ditolak",
      rejectionReason: action === "reject" ? rejectionReason.trim().slice(0, 1000) : "",
      reviewedBy: (user.email || "admin").slice(0, 160),
      reviewedAt: nowIso,
      updatedAt: serverTimestamp(),
    });
    const updated = await getDoc(ref);
    return serializeTicket(updated.id, (updated.data() ?? {}) as Record<string, unknown>);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `event_tickets/${ticketId}`);
  }
}

export async function checkInAdminEventTicket(
  ticketIdOrCode: string,
  checkedIn: boolean
): Promise<EventTicketItem> {
  const user = requireSignedInUser();
  const input = ticketIdOrCode.trim();
  if (!input) {
    throw new ApiError("Masukkan kode tiket atau pilih tiket peserta.", 400);
  }

  try {
    let ticketDoc = await getDoc(doc(db, "event_tickets", input));
    if (!ticketDoc.exists()) {
      const normalizedCode = input.toUpperCase();
      const qSnap = await getDocs(
        query(collection(db, "event_tickets"), where("ticketCode", "==", normalizedCode), limit(1))
      );
      if (!qSnap.empty) {
        ticketDoc = qSnap.docs[0];
      }
    }

    if (!ticketDoc.exists()) {
      throw new ApiError(`Tiket dengan kode "${input}" tidak ditemukan.`, 404);
    }

    const ticket = serializeTicket(ticketDoc.id, ticketDoc.data() as Record<string, unknown>);
    if (checkedIn && ticket.status !== "dikonfirmasi") {
      throw new ApiError(
        `Tiket ${ticket.ticketCode} belum terkonfirmasi (status: ${ticket.status}). Verifikasi pembayaran terlebih dahulu.`,
        400
      );
    }

    const nowIso = new Date().toISOString();
    await updateDoc(doc(db, "event_tickets", ticket.id), {
      checkedInAt: checkedIn ? nowIso : null,
      checkedInBy: checkedIn ? (user.email || "admin").slice(0, 160) : null,
      updatedAt: serverTimestamp(),
    });

    const refreshed = await getDoc(doc(db, "event_tickets", ticket.id));
    return serializeTicket(refreshed.id, (refreshed.data() ?? {}) as Record<string, unknown>);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `event_tickets/${input}`);
  }
}

// ---- Digital Participant Card (QR Pass) Renderer & Exporter ----
export function getTicketStatusMeta(status: EventTicketStatus | string) {
  switch (status) {
    case "dikonfirmasi":
      return { label: "Terkonfirmasi", className: "text-emerald-700" };
    case "menunggu_verifikasi":
      return { label: "Menunggu Verifikasi", className: "text-amber-700" };
    case "ditolak":
      return { label: "Pembayaran Ditolak", className: "text-red-700" };
    default:
      return { label: "Menunggu Pembayaran", className: "text-slate-700" };
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let out = text;
  while (out.length > 0 && ctx.measureText(`${out}${ellipsis}`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out ? `${out.trimEnd()}${ellipsis}` : ellipsis;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (!cleaned) return [];

  // Split into words, breaking ultra-long tokens (like emails/codes) cleanly if they exceed maxWidth
  const rawWords = cleaned.split(" ");
  const tokens: string[] = [];
  for (const word of rawWords) {
    if (ctx.measureText(word).width <= maxWidth) {
      tokens.push(word);
    } else {
      let chunk = "";
      for (const ch of word) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          tokens.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      if (chunk) tokens.push(chunk);
    }
  }

  const lines: string[] = [];
  let current = "";
  let idx = 0;

  while (idx < tokens.length) {
    const token = tokens[idx];
    const candidate = current ? `${current} ${token}` : token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      idx++;
    } else {
      if (!current) {
        current = token;
        idx++;
      }
      if (lines.length + 1 >= maxLines) {
        const rest = [current, ...tokens.slice(idx)].join(" ");
        lines.push(truncateToWidth(ctx, rest, maxWidth));
        return lines;
      }
      lines.push(current);
      current = "";
    }
  }

  if (current) {
    lines.push(
      lines.length + 1 > maxLines
        ? truncateToWidth(ctx, current, maxWidth)
        : current
    );
  }
  return lines.slice(0, maxLines);
}

export async function renderEventTicketCardToCanvas(
  canvas: HTMLCanvasElement,
  ticket: EventTicketItem,
  offlineCheckInNote?: string
): Promise<void> {
  const w = 1280;
  const h = 720;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, w, h);

  // Outer card frame
  drawRoundedRect(ctx, 24, 24, w - 48, h - 48, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#cbd5e1";
  ctx.stroke();

  // Top Tekunara brand accent panel header (Tinta #111426)
  ctx.save();
  drawRoundedRect(ctx, 24, 24, w - 48, 136, 28);
  ctx.clip();
  ctx.fillStyle = "#111426";
  ctx.fillRect(24, 24, w - 48, 136);
  ctx.restore();
  // Square bottom edge of header + thin Tekunara Blue stripe
  ctx.fillStyle = "#111426";
  ctx.fillRect(24, 120, w - 48, 40);
  ctx.fillStyle = "#1E3BE0";
  ctx.fillRect(24, 156, w - 48, 4);

  // Draw crisp Tekunara mark on header left
  const mx = 64;
  const my = 58;
  ctx.fillStyle = "#19C3F0";
  ctx.beginPath();
  ctx.arc(mx + 10, my + 21, 8.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(mx + 1.5, my + 37, 17, 17);
  ctx.fillRect(mx + 22, my + 20, 17, 34);
  ctx.fillRect(mx + 42.5, my + 2, 17, 52);

  // Header copy
  ctx.fillStyle = "#19C3F0";
  ctx.font = "700 15px 'Poppins', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KARTU PESERTA DIGITAL · REGISTRASI ULANG", mx + 76, 76, 660);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 32px 'Poppins', system-ui, sans-serif";
  ctx.fillText("tekunara", mx + 76, 118, 660);

  // Format badge top right
  ctx.textAlign = "right";
  ctx.fillStyle = "#19C3F0";
  ctx.font = "700 16px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(`FORMAT: ${ticket.eventFormat.toUpperCase()}`, w - 64, 76, 320);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 22px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(ticket.ticketCode, w - 64, 118, 320);

  // Vertical perforation divider before QR zone
  const splitX = 870;
  ctx.save();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(splitX, 184);
  ctx.lineTo(splitX, h - 52);
  ctx.stroke();
  ctx.restore();

  // Left area columns with strict non-overlapping gutters
  const col1X = 64;
  const col1W = 356; // 64..420
  const col2X = 448; // 28px gutter after col1
  const col2W = splitX - col2X - 36; // 448..834 (386px wide, 36px margin before dashed line)
  const fullLeftW = splitX - col1X - 36; // 770px wide

  // Section 1: Event Title
  ctx.textAlign = "left";
  ctx.fillStyle = "#1E3BE0";
  ctx.font = "700 14px 'Poppins', system-ui, sans-serif";
  ctx.fillText("NAMA KEGIATAN", col1X, 200, fullLeftW);

  ctx.fillStyle = "#111426";
  ctx.font = "700 26px 'Poppins', system-ui, sans-serif";
  const titleLines = wrapLines(ctx, ticket.eventTitle, fullLeftW, 2);
  const titleStartY = 236;
  const titleLineH = 34;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, col1X, titleStartY + idx * titleLineH, fullLeftW);
  });
  const titleBottomY = titleStartY + Math.max(0, titleLines.length - 1) * titleLineH;

  // Section 2: Schedule (Col 1) & Location (Col 2)
  const row1LabelY = Math.max(296, titleBottomY + 34);
  ctx.fillStyle = "#64748b";
  ctx.font = "600 14px 'Poppins', system-ui, sans-serif";
  ctx.fillText("JADWAL PELAKSANAAN", col1X, row1LabelY, col1W);
  ctx.fillText("LOKASI KEGIATAN", col2X, row1LabelY, col2W);

  const row1ValY = row1LabelY + 26;
  const row1LineH = 24;

  const scheduleText = `${ticket.eventDate}${ticket.eventTime ? ` · ${ticket.eventTime}` : ""}`;
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 17px 'JetBrains Mono', ui-monospace, monospace";
  const scheduleLines = wrapLines(ctx, scheduleText || "-", col1W, 2);
  scheduleLines.forEach((line, idx) => {
    ctx.fillText(line, col1X, row1ValY + idx * row1LineH, col1W);
  });

  ctx.font = "600 17px 'Poppins', system-ui, sans-serif";
  const locLines = wrapLines(ctx, ticket.eventLocation || "Sukabumi", col2W, 2);
  locLines.forEach((line, idx) => {
    ctx.fillText(line, col2X, row1ValY + idx * row1LineH, col2W);
  });

  const row1LineCount = Math.max(scheduleLines.length, locLines.length, 1);
  const row1BottomY = row1ValY + (row1LineCount - 1) * row1LineH;

  // Horizontal Divider
  const dividerY = Math.max(388, row1BottomY + 24);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(col1X, dividerY);
  ctx.lineTo(splitX - 36, dividerY);
  ctx.stroke();

  // Section 3: Participant Details (Col 1 & Col 2)
  const row2LabelY = dividerY + 32;
  ctx.fillStyle = "#64748b";
  ctx.font = "600 14px 'Poppins', system-ui, sans-serif";
  ctx.fillText("NAMA PESERTA", col1X, row2LabelY, col1W);
  ctx.fillText("EMAIL TERDAFTAR", col2X, row2LabelY, col2W);

  const row2ValY = row2LabelY + 28;
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 22px 'Poppins', system-ui, sans-serif";
  const nameLines = wrapLines(ctx, ticket.studentName || "Peserta", col1W, 2);
  nameLines.forEach((line, idx) => {
    ctx.fillText(line, col1X, row2ValY + idx * 28, col1W);
  });

  ctx.font = "500 17px 'Poppins', system-ui, sans-serif";
  ctx.fillStyle = "#334155";
  const emailLines = wrapLines(ctx, ticket.studentEmail || "-", col2W, 2);
  emailLines.forEach((line, idx) => {
    ctx.fillText(line, col2X, row2ValY + idx * 24, col2W);
  });

  const row2BottomY = Math.max(
    row2ValY + Math.max(0, nameLines.length - 1) * 28,
    row2ValY + Math.max(0, emailLines.length - 1) * 24
  );

  // Check-in & Ticket Status Footer Box
  const footerTop = Math.max(528, row2BottomY + 26);
  const footerHeight = Math.min(132, h - 52 - footerTop);
  drawRoundedRect(ctx, col1X, footerTop, fullLeftW, footerHeight, 16);
  ctx.fillStyle = ticket.checkedInAt ? "#ecfdf5" : "#f8fafc";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ticket.checkedInAt ? "#6ee7b7" : "#e2e8f0";
  ctx.stroke();

  const footerTextW = fullLeftW - 44;
  ctx.fillStyle = ticket.checkedInAt ? "#065f46" : "#0f172a";
  ctx.font = "700 16px 'Poppins', system-ui, sans-serif";
  ctx.fillText(
    ticket.checkedInAt
      ? "STATUS: SUDAH REGISTRASI ULANG (HADIR)"
      : "INSTRUKSI REGISTRASI ULANG DI LOKASI",
    col1X + 22,
    footerTop + 34,
    footerTextW
  );

  ctx.fillStyle = "#475569";
  ctx.font = "500 15px 'Poppins', system-ui, sans-serif";
  const noteText = ticket.checkedInAt
    ? `Terverifikasi hadir pada ${new Date(ticket.checkedInAt).toLocaleString("id-ID")}`
    : offlineCheckInNote?.trim() ||
      "Tunjukkan QR Code atau kode tiket kepada panitia di meja registrasi ulang.";
  const noteLines = wrapLines(ctx, noteText, footerTextW, 2);
  noteLines.forEach((l, i) => {
    ctx.fillText(l, col1X + 22, footerTop + 64 + i * 22, footerTextW);
  });

  // Right Side: QR Code Box
  const qrBoxSize = 264;
  const qrCenterX = splitX + (w - 24 - splitX) / 2;
  const qrLeft = qrCenterX - qrBoxSize / 2;
  const qrTop = 204;

  drawRoundedRect(ctx, qrLeft - 14, qrTop - 14, qrBoxSize + 28, qrBoxSize + 28, 20);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#e2e8f0";
  ctx.stroke();

  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, ticket.ticketCode, {
    width: qrBoxSize,
    margin: 1,
    color: { dark: "#022c22", light: "#ffffff" },
  });
  ctx.drawImage(qrCanvas, qrLeft, qrTop, qrBoxSize, qrBoxSize);

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "600 14px 'Poppins', system-ui, sans-serif";
  ctx.fillText("KODE TIKET PESERTA", qrCenterX, qrTop + qrBoxSize + 50, 340);

  ctx.fillStyle = "#022c22";
  ctx.font = "800 32px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(ticket.ticketCode, qrCenterX, qrTop + qrBoxSize + 92, 340);

  ctx.fillStyle = "#047857";
  ctx.font = "700 13px 'Poppins', system-ui, sans-serif";
  ctx.fillText("SCAN / SEBUTKAN KODE SAAT CHECK-IN", qrCenterX, qrTop + qrBoxSize + 128, 340);
}

export async function generateEventTicketQrDataUrl(ticketCode: string): Promise<string> {
  return QRCode.toDataURL(ticketCode, {
    width: 240,
    margin: 1,
    color: { dark: "#022c22", light: "#ffffff" },
  });
}

export async function downloadEventTicketCardPng(
  ticket: EventTicketItem,
  offlineCheckInNote?: string
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderEventTicketCardToCanvas(canvas, ticket, offlineCheckInNote);
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = `Kartu-Peserta-${ticket.ticketCode}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadEventTicketCardPdf(
  ticket: EventTicketItem,
  offlineCheckInNote?: string
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderEventTicketCardToCanvas(canvas, ticket, offlineCheckInNote);
  const imgData = canvas.toDataURL("image/jpeg", 0.94);

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a5",
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, "JPEG", 0, 0, pageW, pageH, undefined, "FAST");
  pdf.save(`Kartu-Peserta-${ticket.ticketCode}.pdf`);
}
