# Firestore Security Specification (`aridevstudio.com`)

## 1. Data Invariants
1. **Admin Authority**: Only verified Google users whose email is `aridevstudio@gmail.com` (`email_verified == true`) or whose UID exists in `/admins/{uid}` may mutate catalog content, view all students/inquiries/payments, approve payments, or grant course access.
2. **PII Isolation**:
   - `/inquiries` allows public creation (strictly `status == 'baru'`) and restricts `get`/`list`/`update`/`delete` to admins.
   - `/belajar_students/{uid}` restricts `get` to `uid == request.auth.uid` or admin; `list` and `delete` strictly to admins. Students cannot flip `isActive` or `email`.
   - `/belajar_payment_proofs/{paymentId}` allows `get` only to the owning student or admin, and forbids `list` completely.
3. **Paid Course & Payment Integrity**:
   - On `/belajar_enrollments/{enrollmentId}`, a non-admin student may create `accessStatus == 'aktif'` **only** when the referenced course's `price == 0`. Paid courses must start at `accessStatus == 'menunggu_konfirmasi'` with `priceSnapshot == course.price`.
   - Students cannot self-approve `/belajar_payments/{paymentId}` (`status: 'disetujui'`), alter `amount`, or modify `reviewedBy`/`reviewedAt`.
   - Students can only upload proof transitions (`menunggu_pembayaran`/`ditolak` -> `menunggu_verifikasi`).
4. **Protected Video Content**:
   - `/belajar_lesson_media/{lessonId}` exposes `videoUrl` only if `isFreePreview == true`, caller is admin, or caller holds an active enrollment doc `/belajar_enrollments/{uid}__{courseId}` with `accessStatus == 'aktif'`.
5. **Suspended Student Lockout**:
   - Student writes to enrollments, progress, discussions, and payments require their `/belajar_students/{uid}` doc to have `isActive == true` (unless admin).
6. **Immutability & Timestamps**:
   - `createdAt` must equal `request.time` on create and remain immutable on update.
   - `updatedAt` must equal `request.time` on create/update.
   - Every string, list, and document ID is strictly size-bounded.

## 2. Dirty Dozen Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unverified Admin Email Spoof**: User with `email: "aridevstudio@gmail.com"`, `email_verified: false` tries `DELETE /courses/test`.
2. **Self-Granted Admin Role**: Non-admin user writes `/admins/{uid}` with `{ email, label, createdAt }`.
3. **Paid Course Free Enrollment Bypass**: Student creates `/belajar_enrollments/{uid}__bcrs-fullstack-web` with `accessStatus: "aktif"`, `priceSnapshot: 0`.
4. **Self-Approved Payment**: Student updates `/belajar_payments/pay1` setting `status: "disetujui"`.
5. **Tampered Payment Amount**: Student creates `/belajar_payments/pay2` with `amount: 1000` for a Rp 249.000 course.
6. **Shadow Field Injection on Student Profile**: Student updates `/belajar_students/{uid}` adding `{ isAdmin: true, isActive: true }`.
7. **PII Scraping**: Signed-in student queries `LIST /belajar_students` or `GET /belajar_students/otherUid`.
8. **Payment Proof Enumeration**: Signed-in student runs `LIST /belajar_payment_proofs` or `GET /belajar_payment_proofs/otherPayment`.
9. **Locked Lesson Video Theft**: Non-enrolled student calls `GET /belajar_lesson_media/bls-fs-4` (`isFreePreview: false`).
10. **Inquiry Read Leak**: Non-admin signed-in user calls `LIST /inquiries`.
11. **ID Poisoning**: Attacker writes `/inquiries/<1500-char-id>` with oversized payload.
12. **Client Timestamp Forgery**: Student creates `/belajar_discussions/d1` with `createdAt: "2099-01-01T00:00:00Z"`.
