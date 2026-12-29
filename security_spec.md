# Firestore Security Specification (`course.aridevstudio.com`)

## 1. Data Invariants
1. **Admin Authority**: Only verified Google users whose email is `aridevstudio@gmail.com` (`email_verified == true`) or whose UID exists in `/admins/{uid}` may mutate catalog content, view all students/inquiries/payments/tickets, approve payments or event tickets, moderate reviews, or manage event access.
2. **PII Isolation**:
   - `/inquiries` allows public creation (strictly `status == 'baru'`, `adminNotes == ''`, and valid email syntax `^[^\s@]+@[^\s@]+\.[^\s@]+$`) and restricts `get`/`list`/`update`/`delete` to admins.
   - `/belajar_students/{uid}` restricts `get` to `uid == request.auth.uid` or admin; `list` and `delete` strictly to admins. Students cannot flip `isActive` or `email`, and `avatarUrl` must be empty or `http(s)://`.
   - `/belajar_payment_proofs/{paymentId}` and `/event_ticket_proofs/{ticketId}` allow `get` only to the owning student or admin, and forbid `list` completely.
3. **Paid Course & Payment Integrity**:
   - On `/belajar_enrollments/{enrollmentId}`, a non-admin student may create `accessStatus == 'aktif'` **only** when the referenced course's `price == 0`. Paid courses must start at `accessStatus == 'menunggu_konfirmasi'` with `priceSnapshot == course.price`.
   - Once a student sets `certificateCode` or `completedAt`, both fields are immutable for non-admin updates.
   - Students cannot self-approve `/belajar_payments/{paymentId}` (`status: 'disetujui'`), alter `amount`, or modify `reviewedBy`/`reviewedAt`.
   - Students can only upload proof transitions (`menunggu_pembayaran`/`ditolak` -> `menunggu_verifikasi`).
4. **Sequential Certificate Counters**:
   - `/certificate_counters/{counterId}` restricts document IDs to `^cert_(global|[0-9]{4}(_[0-9]{2})?)$` and requires `isActiveStudent()` (or `isAdmin()`) for reads, initial creation (`seq == 1`), and strictly monotonic increments (`seq == existing().seq + 1`).
5. **Protected Video Content, Progress & Discussions**:
   - `/belajar_lesson_media/{lessonId}` exposes `videoUrl` only if `isFreePreview == true`, caller is admin, or caller holds an active enrollment doc `/belajar_enrollments/{uid}__{courseId}` with `accessStatus == 'aktif'`.
   - `/belajar_progress/{progressId}` and `/belajar_discussions/{discussionId}` student creation checks that the target `lessonId` exists in `/belajar_lessons`, matches `courseId`, and the student either holds an active enrollment or the lesson has `isFreePreview == true`.
6. **Verified Course Graduate Reviews**:
   - `/belajar_reviews/{studentId}__{courseId}` allows public reads only when `isPublished == true` (plus owner/admin read).
   - Non-admin students may create a review only if `isPublished == false` and they hold an active, completed/certified enrollment for that course. Only admins can toggle `isPublished`.
7. **Event Ticketing, Protected Online Links & Venue Maps**:
   - `/event_tickets/{studentId}__{eventId}` enforces server price parity (`incoming().amount == getEventTicketPrice(eventId)`) against published `'open'` events; paid events must start at `menunggu_pembayaran` with empty `checkedInAt`/`reviewedBy`, while free events (`amount == 0`) start at `dikonfirmasi`.
   - `/event_meeting_access/{eventId}` restricts `get` strictly to admins or users holding a confirmed ticket (`status == 'dikonfirmasi'`) for that event, and restricts `list` to admins.
8. **URL Scheme & Payload Invariants**:
   - External URLs (`registrationUrl`, `meetingUrl`, `googleMapsUrl`, `portfolioUrl`, `trailerUrl`, `videoUrl`, `avatarUrl`, `studentAvatarUrl`) must be empty or match `^https?://.+`, rejecting `javascript:`, `data:`, and `vbscript:` payloads.
   - `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create/update.
   - Every string, list, and document ID (`isValidId`, `isValidCompositeId`) is strictly size- and character-bounded.
9. **Suspended Student Lockout**:
   - Student writes to enrollments, progress, discussions, reviews, certificate counters, payments, and event tickets require `/belajar_students/{uid}` to have `isActive == true`.

## 2. Dirty Dozen Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unverified Admin Email Spoof**: User with `email: "aridevstudio@gmail.com"`, `email_verified: false` tries `DELETE /courses/test`.
2. **Self-Granted Admin Role**: Non-admin user writes `/admins/{uid}` with `{ email, label, createdAt }`.
3. **Paid Course Free Enrollment Bypass**: Student creates `/belajar_enrollments/{uid}__bcrs-fullstack-web` with `accessStatus: "aktif"`, `priceSnapshot: 0`.
4. **Self-Approved Payment / Ticket**: Student updates `/belajar_payments/pay1` setting `status: "disetujui"`, or updates `/event_tickets/{uid}__evt1` setting `status: "dikonfirmasi"`.
5. **Tampered Payment / Ticket Amount**: Student creates `/belajar_payments/pay2` with `amount: 1000` for a Rp 249.000 course, or `/event_tickets/{uid}__evt1` with `amount: 0` for a paid event.
6. **Shadow Field Injection on Student Profile**: Student updates `/belajar_students/{uid}` adding `{ isAdmin: true, isActive: true }`.
7. **PII & Proof Scraping**: Signed-in student queries `LIST /belajar_students`, `GET /belajar_students/otherUid`, `LIST /belajar_payment_proofs`, or `LIST /event_ticket_proofs`.
8. **Locked Lesson Video / Progress / Discussion Bypass**: Non-enrolled student calls `GET /belajar_lesson_media/bls-fs-4` (`isFreePreview: false`), or tries to mark completion / post discussion on a paid lesson.
9. **Unconfirmed Event Meeting Link Theft**: Signed-in user without a `dikonfirmasi` ticket calls `GET /event_meeting_access/evt-1` or `LIST /event_meeting_access`.
10. **Fake / Pre-Published Review Injection**: Non-graduate student creates `/belajar_reviews/{uid}__course1` with `isPublished: true`.
11. **Executable URI Scheme Injection**: Admin/compromised writer attempts to write `javascript:alert(1)` into `event_meeting_access.googleMapsUrl`, `belajar_lesson_media.videoUrl`, or `mentors.portfolioUrl`.
12. **ID Poisoning & Client Timestamp Forgery**: Attacker writes `/inquiries/<1500-char-id>` or invalid email, or creates `/belajar_discussions/d1` with `createdAt: "2099-01-01T00:00:00Z"`.
