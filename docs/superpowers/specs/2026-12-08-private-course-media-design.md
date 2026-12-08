# Private course media — design

**Date:** 2026-12-08
**Status:** implemented on `feat/private-course-media` (backend unit-tested; frontend specs authored but unrun — see note below)
**Advances:** `docs/petaxai-laerning 2.0/MUST_HAVE.md` → P0 "Private course media (no permanent public R2 URLs)"; §8 "Secure video delivery", "Private file storage and controlled downloads".
**Repos touched:** `majestic-warhorse` (Angular frontend), `majestic-warhorse-backend` (Logic API).

## Intent and why

Today every uploaded object is reachable through a permanent, unauthenticated
URL. `getFilePublicUrl(key)` returns `${R2_PUBLIC_URL}/${key}`
(`utils/fileStorage.ts`), that value is stored in course/lesson/file rows and
embedded directly as `<video src>` and download links across the app. If the
R2 bucket serves a public dev URL or custom domain, anyone who ever sees a URL
keeps access forever, with no enrolment or auth check. The acceptance criterion
is blunt: **private media must not be world-readable.**

The fix: course *content* (videos, lesson documents, library files) lives in a
**private** bucket and is served only through **short-lived, access-checked
presigned URLs**. Course *imagery* (thumbnails, avatars) stays public and
fast, served exactly as today.

## Goals

- Course videos, lesson/attachment documents, and library files are not
  reachable without a current, access-checked, short-lived URL.
- Playback keeps native seeking/Range behaviour (presigned URL used directly as
  the media source).
- Document downloads stay access-checked (free/published or enrolled/purchased;
  staff and course creator always pass) — the rule already in
  `canDownloadCourseFile`.
- Existing already-uploaded content is migrated into the private bucket so the
  gap closes for current media, not only new uploads.
- Course thumbnails and profile avatars keep loading with no mint round-trip.

## Non-goals

- Changing the DB schema of `files`/course rows (keys stay object-path strings).
- Reworking external providers (YouTube/Vimeo/Loom/Drive/Zoom) — those pass
  through the player unchanged and are never our storage.
- Per-object expiry policy, watermarking, or DRM.
- Backfilling access analytics on media.

## Anti-goals (would make this a failure even if it "works")

- A design where a leaked URL still grants permanent access.
- Breaking playback or resume for already-enrolled students during rollout.
- Routing thumbnail/avatar loads through a mint call and making listings slower.
- Leaving a window where existing videos are copied to private but still
  readable in the old public bucket.

## Constraints

- **R2 public access is bucket-level, not per-object.** Keeping thumbnails
  public while content is private requires two buckets — it cannot be done with
  one bucket and per-object ACLs.
- The frontend bundle must hold no R2 credentials; presigning happens
  server-side only (`OPERATIONS.md` secrets rule).
- All content routes already sit behind the JWT gate; the mint endpoint must
  additionally enforce the same course-access rule as `get-blob`.
- Keys are stored as bucket-less object paths; the first path segment is a
  stable type prefix set by the uploader (`course-upload.service.ts`,
  `library.service.ts`, `registration-page.service.ts`).

## Prefix taxonomy (the public/private classifier)

Upload prefixes in use today (first segment of the object key):

| Prefix | Content | Bucket |
| --- | --- | --- |
| `cover-image` | course cover images | **public** |
| `course`, `chapter` | course/chapter imagery | **public** |
| `profile` | user avatars | **public** |
| `video-file` | lesson videos | **private** |
| `attachment` | lesson documents | **private** |
| `library` | library files | **private** |
| `uploads` | default/fallback | **private** (safe default) |

Rule: a single `PUBLIC_PREFIXES` set in `utils/fileStorage.ts` classifies a key.
Unknown/missing prefix → **private** (fail safe: never accidentally publish).

## Approaches considered

- **A — Presigned GET URLs (chosen).** An access-checked endpoint mints a
  short-lived R2 presigned URL on demand; the frontend uses it as the media
  source / download href. R2 serves the bytes, so video seeking stays native and
  the backend stays cheap. Cost: consumers must mint just-in-time; a minted URL
  works for its TTL.
- **B — Proxy everything through Logic.** All media streams through the backend
  with per-request auth. Tightest control, but all media bandwidth hits the
  backend and `<video>` can't send an auth header (needs blob-fetch or query
  token anyway).
- **C — Hybrid.** Presigned for video, proxy for documents. More surface area.

**Picked A.** It matches the checklist, keeps seeking native, and the existing
`get-blob` proxy stays usable for documents with only its fetch source changed.
B's backend-bandwidth cost is unnecessary when R2 can serve directly; C's extra
surface isn't worth it since A covers both playback and download.

## The design

### Buckets

- **Public bucket** = the current `majestic` bucket, public access unchanged.
  Holds image prefixes. `R2_PUBLIC_URL` keeps pointing here.
- **Private bucket** = new (e.g. `majestic-private`), **no** public access.
  Holds content prefixes. New env: `R2_PRIVATE_BUCKET_NAME`.

Same R2 account/credentials and S3 client; only the target bucket differs per
operation, chosen by key prefix.

### Backend — `majestic-warhorse-backend`

1. **`utils/fileStorage.ts`**
   - `PUBLIC_PREFIXES` set + `isPublicKey(key)` / `bucketForKey(key)` helpers.
   - `getFilePublicUrl(key)` returns a CDN URL **only** for public keys;
     for a private key it returns the bare key (never a permanent URL) so no
     caller can leak one by accident.
   - `enrichFileRecord` sets `url` to the public URL for public keys and to
     `null`/the key for private keys (callers mint when needed).
   - Keep `normalizeStoredFileKey`, `parseByteRange`, SSRF allowlist as-is.

2. **`features/file/file.controller.ts`**
   - Constructor keeps one `S3Client`; add `privateBucketName` from config.
   - `uploadFile` / `updateFile`: choose bucket via `bucketForKey(objectKey)`.
   - **New** `getSignedMediaUrl` handler → `POST /file/signed-url`
     `{ key | fileUrl, course_id? }`. Reuses `canDownloadCourseFile` exactly as
     `get-blob` does (401 without JWT when `course_id` present, 403 when not
     allowed). For a private key, returns
     `{ url, expiresIn, expiresAt }` via `@aws-sdk/s3-request-presigner`
     `getSignedUrl(s3, new GetObjectCommand(...), { expiresIn })`. For a public
     key, returns the plain public URL (no signing). TTL from
     `R2_SIGNED_URL_TTL_SECONDS` (default 900 = 15 min).
   - `getBlobById` (`POST /file/get-blob`): **stop** axios-fetching the public
     URL; stream the object straight from S3 (`GetObjectCommand` against
     `bucketForKey(key)`). Keeps the existing access checks and attachment
     disposition; this is what makes document download work on the private
     bucket. SSRF allowlist branch only applies to genuinely external
     (`http(s)` non-storage) values, which stay proxied as before.
   - `getFileById` (staff raw stream) already streams from S3 — update to pick
     the bucket by prefix.

3. **`features/file/file.routes.ts`** — add
   `fileRouter.post('/signed-url', auth, getSignedMediaUrl)`. (JWT required; the
   handler enforces course access.)

4. **`config.ts`** — add `r2Storage.privateBucketName`
   (`R2_PRIVATE_BUCKET_NAME`) and `r2Storage.signedUrlTtlSeconds`
   (`R2_SIGNED_URL_TTL_SECONDS`, default 900).

5. **Dependency** — add `@aws-sdk/s3-request-presigner` (official v3 companion
   to the `@aws-sdk/client-s3` already present). Pinned to the same minor.

6. **Migration script** — `scripts/migrate-content-to-private-bucket.ts`
   (run with `ts-node`/`tsx`): list the public bucket, for each content-prefixed
   key `CopyObject` → private bucket, verify with `HeadObject` on the
   destination, then `DeleteObject` from the public bucket. Idempotent
   (skip when destination already exists), logs a summary, supports `--dry-run`.
   Ordering guarantee: copy+verify before delete, so no object is ever absent
   from both buckets. DB keys are unchanged (same object paths), so no data
   migration — only object relocation.

7. **Tests (Vitest)** — extend `utils/fileStorage.test.ts` for
   `isPublicKey`/`bucketForKey` (each prefix + unknown → private); controller
   test for `getSignedMediaUrl` access rules (no JWT + course_id → 401;
   no access → 403; allowed → signed url; public key → plain url). Reuse the
   existing `canDownloadCourseFile`/enrolment mocking pattern.

### Frontend — `majestic-warhorse`

1. **New** `media-url-api.service.ts` (in `services/api-service/`) →
   `getSignedUrl({ key | fileUrl, courseId? })` → `POST file/signed-url`.
   Routed through the feature facade/effects per the NgRx call-path rule where a
   component consumes it; a thin service call is acceptable for the player's
   imperative just-in-time mint (documented as the one imperative exception,
   mirroring `file-download-api.service.ts`).
2. **Playback** — before setting the player source for a `file`-mode video,
   mint a signed URL and use it as `videoUrl`. External providers
   (YouTube/etc.) and public images are untouched. Re-mint on load, not on a
   timer (15-min TTL covers a lesson; on `error`/expiry, re-mint once).
3. **Downloads** — `file-download-api.service.ts` already posts to `get-blob`
   with `course_id`; no change needed (backend now streams from the private
   bucket). Optionally switch to `signed-url` later; out of scope here.
4. Audit the surfaces that embed a stored content URL (course-details,
   attachment-accordion, library-page) and route them through the mint call;
   image surfaces keep using the public URL.

### Docs

- `OPERATIONS.md` — two-bucket model, new env vars, the migration/drill step,
  and R2 versioning note on the **private** bucket.
- `MUST_HAVE.md` — move the P0 item to "recently completed" (minus any
  deferred frontend surface), flip §8 "Secure video delivery" / "Private file
  storage" to done.
- `STYLING.md` — unaffected (no visual change).

## Rollout order (no open-access window)

1. Create the private bucket (no public access) + set env vars in each
   environment.
2. Deploy backend: bucket-by-prefix routing, mint endpoint, `get-blob` streaming
   from S3. New uploads now land private; reads still work from either bucket by
   prefix.
3. Run the migration script (copy+verify+delete) per environment.
4. Deploy frontend playback mint.
5. Disable public access on content by confirming no content-prefixed object
   remains in the public bucket (script summary = 0 remaining).

## What's left to the builder

- Exact private bucket name per environment (infra/ops decision).
- Whether the player re-mint-on-error retries once or shows a "reload" affordance
  (UX nicety; default: silent single re-mint, then surface the existing error).
- Whether to also convert document downloads to signed URLs now or keep the
  proxy (kept as proxy here; converting is a later, isolated change).

## Implementation note (2026-12-08)

Built on `feat/private-course-media` (one branch per repo). Backend: Tasks 1–5
with Vitest (full suite 183/183, typecheck + gts lint clean). Frontend
(`media-url-api.service` + course-details playback mint + player `mediaError`
output): the Angular Karma test build is currently broken on the parent
`chore/angular-18-to-21` branch (a `store-sanitizer.spec.ts` TS2345 error and a
missing `src/styles.scss`, both unrelated to this feature), so the two authored
frontend specs could not be executed here. Frontend code was verified with
`npm run build` instead. Re-run the frontend specs once the upgrade branch's
test build is green.
