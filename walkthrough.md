# Security Summary

**Reviewed Files**: 26
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Vulnerable Third-Party Dependency | `package.json`, `src/lib/xlsxWriter.ts` | 14 | The `xlsx` (`0.18.5`) dependency carried unresolved prototype pollution and regular-expression denial-of-service risks during spreadsheet generation. | High | Fixed | Removed `xlsx` from `package.json` and built a zero-dependency typed OOXML `.xlsx` writer (`downloadXlsxWorkbook`) with XML escaping and spreadsheet formula neutralization. |
| Unsafe Clickable Link & Media Schemes | `src/lib/urlSafety.ts`, `src/pages/EventDetailPage.tsx`, `src/components/event/EventTicketCardModal.tsx`, `src/lib/eventTicketApi.ts`, `src/lib/api.ts`, `src/lib/belajarApi.ts` | 7 | Several URL fields (`meetingUrl`, `googleMapsUrl`, `registrationUrl`, `portfolioUrl`, `videoUrl`, `resources[].url`) accepted unvalidated schemes or used permissive display checks that could pass executable links (`javascript:` / `data:`) to clickable anchors. | High | Fixed | Added strict `isSafeHttpUrl` / `sanitizeHttpUrl` validation across write APIs and JSX link sinks (`EventDetailPage`, `EventTicketCardModal`, `BelajarPlayerPage`, `BelajarDashboardPage`, `MentorsSection`, `CourseDetailPage`, `Footer`, `ContactPage`), and rejected non-`http(s)` meeting/map links in `saveAdminEventMeetingAccess`. |
| Prototype Pollution in Backup & Admin Patches | `src/lib/urlSafety.ts`, `src/lib/backupApi.ts`, `src/lib/api.ts` | 56 | Backup import validation (`parseAndValidateBackupFile`) and `adminPatch` did not recursively strip `__proto__`, `constructor`, or `prototype` keys or restrict unknown collection schemas with a fallback object spread. | High | Fixed | Introduced `stripUnsafeDeep` and `isSafeObjectKey`, enforced `Object.prototype`/`null` prototype checks in `isPlainObject`, allowlisted `adminPatch` fields (`status`, `adminNotes`, `isPublished`, `isFeatured`, `sortOrder`), and replaced fallback object spreads in `backupApi.ts` with explicit allowlisted normalizers. |
| Lesson Access & Completion Bypass (Express/SQLite) | `server/belajarRoutes.ts` | 1320 | Non-enrolled students could mark paid lessons as completed or save notes without checking `is_free_preview`, and `recomputeEnrollmentCompletion` could stamp a certificate code even if `access_status` was not active. | High | Fixed | Required either an active enrollment (`access_status === 'aktif'`) or `is_free_preview === 1` (HTTP 403 otherwise) on completion and note routes, and restricted certificate code generation to active enrollments. |
| Admin Authentication Identifier Bypass (Express) | `server.ts` | 573 | Database-backed admin login allowed an empty `identifier` string to match the first account in the list when verifying credentials, and lacked per-identifier throttling. | High | Fixed | Rejected empty identifiers before password comparison and added a dedicated per-identifier rate limit alongside IP throttling. |
| In-Memory Rate Limiter & Trusted Proxy Spoofing | `server.ts` | 43 | `rateLimitStore` grew unbounded in memory and `getClientIp` unconditionally trusted client-supplied `x-forwarded-for` headers, letting callers spoof arbitrary IPs to bypass login throttling. | Medium | Fixed | Added periodic pruning and a `MAX_RATE_LIMIT_KEYS` cap on `rateLimitStore`, validated IP syntax via `net.isIP`, and ignored `x-forwarded-for` unless `TRUST_PROXY=true`. |
| JSON-LD Script Break-Out & Embedded Trailer Sandbox | `src/lib/seo.ts`, `src/pages/BelajarDetailPage.tsx` | 119 | Structured JSON-LD output did not escape `<`, `>`, `&` characters inside `<script>` content, and course trailer iframes lacked an explicit `sandbox` attribute. | Medium | Fixed | Escaped `<`, `>`, `&` as `\u003c`, `\u003e`, `\u0026` in JSON-LD serialization, filtered `sameAs` URLs via `isSafeHttpUrl`, and restricted trailer iframes with `sandbox="allow-scripts allow-same-origin allow-presentation"` and strict `referrerPolicy`. |
| Missing HTTP & Static Proof Security Headers | `vercel.json`, `server.ts`, `server/belajarRoutes.ts` | 19 | Production static responses and uploaded proof streams omitted `Permissions-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, and strict non-script CSP headers on `/assets/uploads` and payment proof downloads. | Medium | Fixed | Configured `Permissions-Policy`, `HSTS`, `COOP: same-origin-allow-popups` (preserving Google Sign-In popup), and iframe-compatible CSP headers in `vercel.json` and `server.ts`, plus `default-src 'none'` CSP and dotfile denial on uploaded assets and payment proof streams. |
| Weak Identifier Randomness | `src/lib/firebaseDb.ts`, `src/lib/eventTicketApi.ts`, `src/lib/belajarApi.ts` | 102 | Client-side IDs, invoice codes, and ticket codes relied on `Math.random()` instead of cryptographic randomness. | Low | Fixed | Added `csprngAlnum` backed by `crypto.getRandomValues` and `crypto.randomUUID()` for generated IDs, invoice numbers, and event ticket codes. |
| Firestore Lesson, Counter & URL Rules Hardening | `firestore.rules` | 58 | Firestore rules allowed any verified user (not only active students) to read/increment `certificate_counters`, lacked `http(s)://` format enforcement on external URLs, did not verify lesson/course/access binding on `belajar_progress` or `belajar_discussions`, and allowed `completedAt` overwrites. | High | Fixed | Enforced `isSafeHttpOrEmpty` on catalog, media, avatar, and meeting/map URLs; locked `certificate_counters` to `isActiveStudent()` with strict counter ID format; validated email format on `inquiries`; locked `completedAt` once written; and required lesson existence + active enrollment or `isFreePreview == true` on `belajar_progress` and `belajar_discussions`. |
| Event Gallery URL Validation (Express) | `server.ts` | 297 | Event creation and update endpoints stored `galleryPhotos` URLs without filtering unsafe schemes. | Medium | Fixed | Added `sanitizeGalleryPhotos` on Express event POST/PUT handlers alongside frontend normalization. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Dependency Vulnerability Audit | `package.json`, `bun.lock` | `bun audit` verified zero known vulnerabilities across 514 installed packages. |
| Firestore Default-Deny & PII Isolation | `firestore.rules` | Default `match /{document=**}` denies all reads and writes; `/belajar_students`, `/belajar_payment_proofs`, `/event_ticket_proofs`, `/event_meeting_access`, and `/inquiries` enforce owner/admin/confirmed-ticket boundaries and block PII enumeration. |
| Admin Authority & Email Verification | `firestore.rules` | All privileged catalog, moderation, payment approval, and check-in rules check `request.auth.token.email_verified == true` alongside admin email or `/admins/{uid}` membership. |
| SQLite Queries & Session Integrity | `server.ts`, `server/belajarRoutes.ts` | All SQLite operations use parameterized `?` bindings, `crypto.scryptSync` + `timingSafeEqual` password checks, and HMAC-SHA256 signed session tokens with expiration checks. |
| Upload File Validation | `server.ts`, `server/belajarRoutes.ts` | Payment/ticket proofs verify magic bytes (`JPEG`, `PNG`, `WEBP`, `PDF`) and size caps before persistence, and stream with `X-Content-Type-Options: nosniff` and locked-down CSP headers. |

---

## PoC Verification

### 1. Executable URI Scheme Injection on Event Links & Anchors
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Scheme Handling |
| Impact | High |
| Affected File | `src/lib/eventTicketApi.ts:422`, `src/pages/EventDetailPage.tsx`, `src/components/event/EventTicketCardModal.tsx` |
| Test Scenario | Submitting `javascript:alert(document.domain)` or `data:text/html,<script>alert(1)</script>` as `meetingUrl` or `googleMapsUrl` and rendering it in the participant pass modal or event detail page. |

#### How It Was Fixed
Write handlers validate links strictly against `http:` / `https:`, JSX anchor elements check `isSafeHttpUrl` before assigning `href`, and Firestore rules reject non-`http(s)` strings via `isSafeHttpOrEmpty`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload `javascript:alert(1)` reaches `saveAdminEventMeetingAccess` or Firestore `event_meeting_access` write | Input enters validation layer |
| 2 | `isSafeHttpUrl(rawMapsUrl)` (`src/lib/urlSafety.ts:7`) parses URL protocol and rejects non-`http:`/`https:` schemes; Firestore `isValidEventMeetingAccess` (`firestore.rules:413`) fails `^https?://.+` regex | Rejected with HTTP 400 / `PERMISSION_DENIED` |
| 3 | Even if legacy data existed, UI renderers check `isSafeHttpUrl(...)` before outputting `<a href>` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Non-HTTP(S) links cannot be saved via API or Firestore rules and will never be rendered as clickable anchors.

---

### 2. Vulnerable Spreadsheet Package & Formula Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Vulnerable Third-Party Package & Spreadsheet Formula Evaluation |
| Impact | High |
| Affected File | `src/lib/xlsxWriter.ts`, `src/lib/reportsApi.ts:1054`, `package.json` |
| Test Scenario | Exporting an admin financial report containing a student name `=CMD\|'/C calc'!A0` or generating spreadsheets previously backed by `xlsx@0.18.5`. |

#### How It Was Fixed
Removed `xlsx` completely from dependencies and replaced it with a typed, zero-dependency OOXML writer that escapes XML entities, strips control characters, and neutralizes leading formula triggers (`=`, `+`, `-`, `@`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Report row containing `=CMD\|'/C calc'!A0` is passed to `downloadXlsxWorkbook` (`src/lib/reportsApi.ts:1054`) | Cell string enters `src/lib/xlsxWriter.ts` |
| 2 | `escapeXml` strips invalid XML 1.0 characters and escapes markup, while string cell serialization prefixes leading formula characters (`=`, `+`, `-`, `@`, tab, CR) with `'` | Formula neutralized and XML-escaped |
| 3 | Output workbook opens safely as plain literal text in spreadsheet applications and `bun audit` reports 0 vulnerable packages | **Handled Safely** |

#### Conclusion
**Fix Verified** - Both the vulnerable `xlsx` dependency and formula execution vectors are eliminated.

---

### 3. Prototype Pollution via Backup Import & Admin Patch
#### Summary
| Field | Value |
|---|---|
| Issue Type | Prototype Pollution & Unfiltered Object Merging |
| Impact | High |
| Affected File | `src/lib/urlSafety.ts:56`, `src/lib/backupApi.ts:338`, `src/lib/api.ts:719` |
| Test Scenario | Importing a backup JSON file containing `"__proto__": { "isAdmin": true }` or calling `adminPatch` with `{ "__proto__": {}, "unexpectedField": "evil" }`. |

#### How It Was Fixed
Recursive key sanitization (`stripUnsafeDeep`) drops `__proto__`, `constructor`, and `prototype` at all nesting levels, `isPlainObject` rejects non-plain prototypes, `adminPatch` restricts mutations to 5 allowlisted fields, and backup normalization eliminates generic object spreads.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious JSON enters `parseAndValidateBackupFile` or `adminPatch` (`src/lib/api.ts:719`) | Input enters validation |
| 2 | `stripUnsafeDeep` (`src/lib/urlSafety.ts:56`) skips any key failing `isSafeObjectKey(k)` (`__proto__`, `constructor`, `prototype`); `adminPatch` keeps only `["status", "adminNotes", "isPublished", "isFeatured", "sortOrder"]` | Polluting keys and unapproved fields stripped |
| 3 | Normalized document contains only schema-allowlisted keys with clean object prototypes | **Handled Safely** |

#### Conclusion
**Fix Verified** - Prototype pollution and arbitrary field injection cannot traverse backup imports or patch calls.

---

### 4. Locked Paid Lesson Progress & Discussion Bypass (Server & Firestore)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Enrollment Authorization Check |
| Impact | High |
| Affected File | `server/belajarRoutes.ts:1320`, `firestore.rules:708` |
| Test Scenario | Authenticated student without a paid enrollment sends a completion or note update for a paid lesson (`isFreePreview: false`). |

#### How It Was Fixed
Both Express lesson progress routes and Firestore rules for `belajar_progress` and `belajar_discussions` verify that the lesson exists under the specified `courseId` and require either an active enrollment (`aktif`) or `isFreePreview == true`. Certificate allocation only runs for active enrollments, and `completedAt` is immutable once set.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-enrolled student submits progress/discussion write referencing paid `lessonId` | Request reaches Express route or Firestore rules |
| 2 | `server/belajarRoutes.ts:1313-1324` finds `!enrolled && lessonRow.is_free_preview !== 1`; `firestore.rules:719-725` evaluates `hasActiveEnrollment(incoming().courseId) || isFreePreview == true` -> `false` | Blocked with HTTP 403 / `PERMISSION_DENIED` |
| 3 | Completion progress, certificate issuance, and discussions remain strictly confined to authorized students | **Handled Safely** |

#### Conclusion
**Fix Verified** - Non-enrolled students cannot mark paid lessons completed, forge completion timestamps, or post in locked lesson discussions.

---

### 5. Empty-Identifier Admin Login & Rate-Limit IP Spoofing
#### Summary
| Field | Value |
|---|---|
| Issue Type | Authentication Bypass & Throttle Spoofing |
| Impact | High |
| Affected File | `server.ts:79`, `server.ts:549`, `server.ts:573` |
| Test Scenario | Attacker POSTs `/api/admin/auth/login` with `{ "identifier": "", "password": "..." }` while rotating fake `X-Forwarded-For` headers to bypass IP rate limiting. |

#### How It Was Fixed
Empty identifiers are rejected immediately before account matching, login attempts are rate-limited per identifier as well as per IP, and `X-Forwarded-For` is ignored unless `TRUST_PROXY=true` with valid IP syntax checking (`net.isIP`) and bounded map pruning.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Login request arrives with `X-Forwarded-For: 1.2.3.4` and empty `identifier: ""` | Request enters `server.ts:545` |
| 2 | `getClientIp` ignores unverified `x-forwarded-for` (`TRUST_PROXY !== "true"`), uses validated socket address; line `573` detects `!identifier` and rejects the account check | Login denied and throttle keyed to real client IP |
| 3 | Excess login attempts are cleanly blocked without unbounded memory growth | **Handled Safely** |

#### Conclusion
**Fix Verified** - Empty-identifier account matching is blocked and IP-based login throttling cannot be bypassed via forged headers.
