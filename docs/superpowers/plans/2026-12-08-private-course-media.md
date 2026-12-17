# Private Course Media Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve course content (videos, documents, library files) from a private R2 bucket via short-lived, access-checked presigned URLs, while thumbnails and avatars stay public.

**Architecture:** Two R2 buckets on one S3 client — the existing public `majestic` (image prefixes) and a new private bucket (content prefixes), chosen per object by the key's first path segment, defaulting to private. A new access-checked `POST /file/signed-url` mints presigned GET URLs; the document-download proxy streams from S3 instead of fetching the public URL; the Angular player mints a signed URL just-in-time for file-mode videos. A one-time script relocates existing content objects into the private bucket (copy → verify → delete).

**Tech Stack:** Node + Express + TypeScript (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`), Vitest; Angular 18, Karma/Jasmine.

**Spec:** `docs/superpowers/specs/2026-12-08-private-course-media-design.md`

## Global Constraints

- No R2 credentials in the frontend bundle; presigning is server-side only.
- Signed-URL TTL default **900** seconds (`R2_SIGNED_URL_TTL_SECONDS`).
- Public key prefixes are exactly: `cover-image`, `course`, `chapter`, `profile`. Any other or missing prefix → **private** (fail safe).
- Private bucket name from `R2_PRIVATE_BUCKET_NAME`; public bucket stays `R2_BUCKET_NAME` / default `majestic`.
- DB values are unchanged (object-path keys); this change relocates objects, not rows.
- Keep the existing SSRF allowlist behaviour for genuinely external (non-storage) URLs.
- Backend TS scripts run via `ts-node` (as `start:dev` does); tests via `vitest run`; lint via `gts`.

## Review Focus

- **A leaked/expired presigned URL:** after TTL it returns 403 from R2; the player must re-mint once on media error, not loop. (Task 7)
- **Private key with no `course_id` and no JWT at the mint endpoint:** must 401, never mint. (Task 2)
- **Enrolled-but-different-course request:** mint for course A while enrolled only in B must 403. (Task 2)
- **Unknown/empty prefix classified public by mistake:** would re-expose content; classifier must default such keys to private. (Task 1)
- **Migration interruption after copy, before delete:** object must exist in private (verified) before the public copy is deleted, so it is never absent from both. (Task 5)

---

### Task 1: Bucket classifier + config

**Files:**
- Modify: `config.ts` (add to the `r2Storage` object)
- Modify: `utils/fileStorage.ts`
- Test: `utils/fileStorage.test.ts`

**Interfaces:**
- Consumes: existing `normalizeStoredFileKey`, `stripBucketPrefix`.
- Produces:
  - `config.r2Storage.privateBucketName: string` (env `R2_PRIVATE_BUCKET_NAME`, default `''`)
  - `config.r2Storage.signedUrlTtlSeconds: number` (env `R2_SIGNED_URL_TTL_SECONDS`, default `900`)
  - `export const PUBLIC_PREFIXES: ReadonlySet<string>`
  - `export function isPublicKey(key: string): boolean` — normalizes the key, takes its first `/`-segment, returns `true` only when that segment is in `PUBLIC_PREFIXES`. External `http(s)` values → `false` (they are not our keys).
  - `getFilePublicUrl(key)` changed: for a public key, unchanged (`base/key`); for a private key, returns the **bare normalized key** (no base), so a usable reference survives without publishing a URL. External `http(s)` still passes through unchanged.

- [ ] **Step 1: Write the failing tests** in `utils/fileStorage.test.ts`

```ts
describe('isPublicKey', () => {
  it('treats image prefixes as public', () => {
    for (const k of ['cover-image/a.png', 'course/c.jpg', 'chapter/x.jpg', 'profile/u.png'])
      expect(isPublicKey(k)).toBe(true);
  });
  it('treats content and unknown/empty prefixes as private', () => {
    for (const k of ['video-file/v.mp4', 'attachment/d.pdf', 'library/l.pdf', 'uploads/f.bin', 'x/y.bin', ''])
      expect(isPublicKey(k)).toBe(false);
  });
  it('treats external urls as not-public (pass-through elsewhere)', () => {
    expect(isPublicKey('https://youtu.be/abc')).toBe(false);
  });
});

describe('getFilePublicUrl', () => {
  it('returns a CDN url for a public key', () => {
    expect(getFilePublicUrl('cover-image/a.png')).toBe('https://files.example.com/cover-image/a.png');
  });
  it('returns the bare key for a private key (no permanent url)', () => {
    expect(getFilePublicUrl('video-file/v.mp4')).toBe('video-file/v.mp4');
  });
  it('passes external urls through', () => {
    expect(getFilePublicUrl('https://youtu.be/abc')).toBe('https://youtu.be/abc');
  });
});
```

Set `config.r2Storage.publicUrl` in the test mock to `https://files.example.com` (extend the existing `vi.mock('../config')`).

- [ ] **Step 2: Run to verify it fails** — `npx vitest run utils/fileStorage.test.ts` → FAIL (`isPublicKey` undefined).
- [ ] **Step 3: Implement** `PUBLIC_PREFIXES`, `isPublicKey`, and the `getFilePublicUrl` private-key branch in `utils/fileStorage.ts`; add the two config fields in `config.ts`.
- [ ] **Step 4: Run** — `npx vitest run utils/fileStorage.test.ts` → PASS.
- [ ] **Step 5: Commit** — `feat(file): classify R2 keys public/private by prefix`.

---

### Task 2: Signed-URL mint endpoint

**Files:**
- Modify: `package.json` (add `@aws-sdk/s3-request-presigner`, same minor as `@aws-sdk/client-s3`)
- Create: `utils/signedUrl.ts`
- Modify: `features/file/file.controller.ts` (new handler + `privateBucketName` field + `bucketForKey`)
- Modify: `features/file/file.routes.ts`
- Test: `utils/signedUrl.test.ts`, `features/file/file.controller.signed-url.test.ts`

**Interfaces:**
- Consumes: `isPublicKey`, `getFilePublicUrl`, `normalizeStoredFileKey` (Task 1); `config.r2Storage.{privateBucketName,signedUrlTtlSeconds}`; existing `resolveAuthContextFromRequest`, `enrollmentService.checkAccess`, `canDownloadCourseFile` rule.
- Produces:
  - `utils/signedUrl.ts`: `export function createSignedGetUrl(s3: S3Client, bucket: string, key: string, expiresIn: number): Promise<string>` (wraps `getSignedUrl(s3, new GetObjectCommand({Bucket,Key}), {expiresIn})`).
  - Controller method `getSignedMediaUrl(req, res)` → `POST /file/signed-url`. Body `{ key?|fileUrl?, course_id?|courseId? }`. Response `{ url: string; expiresIn: number | null; expiresAt: string | null }`.
  - Controller method `private bucketForKey(key: string): string` → `isPublicKey(key) ? this.defaultBucketName : this.r2Config.privateBucketName`.
  - Route: `fileRouter.post('/signed-url', auth, getSignedMediaUrl)`.

Handler logic (one reasonable implementation):
- resolve `value = body.key || body.fileUrl`; 400 if empty.
- external `http(s)` non-storage value → return `{ url: value, expiresIn: null, expiresAt: null }` (pass-through for YouTube etc.).
- `objectKey = normalizeStoredFileKey(value)`.
- public key → `{ url: getFilePublicUrl(objectKey), expiresIn: null, expiresAt: null }`.
- private key → if `course_id` present, enforce access exactly as `getBlobById` does (resolve auth → 401 on failure; `canDownloadCourseFile` → 403 when not allowed); then `url = await createSignedGetUrl(this.s3, this.bucketForKey(objectKey), objectKey, ttl)`, `expiresIn = ttl`, `expiresAt = new Date(Date.now()+ttl*1000).toISOString()`.

- [ ] **Step 1: Write `utils/signedUrl.test.ts`**

```ts
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: vi.fn().mockResolvedValue('https://private.example.com/signed?x=1'),
}));
it('presigns a GET for the given bucket/key with the ttl', async () => {
  const s3 = {} as any;
  const url = await createSignedGetUrl(s3, 'majestic-private', 'video-file/v.mp4', 900);
  expect(url).toContain('signed');
  const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
  expect(getSignedUrl).toHaveBeenCalledWith(s3, expect.anything(), { expiresIn: 900 });
});
```

- [ ] **Step 2: Write `features/file/file.controller.signed-url.test.ts`** — mock `@aws-sdk/client-s3` (so the constructor's `HeadBucketCommand` send is inert), `@aws-sdk/s3-request-presigner`, `../enrollment` (`enrollmentService.checkAccess`), `../../utils/resolveAuthFromRequest`, and `../../dbhandler/postgres`. Instantiate `FileController` and call `getSignedMediaUrl` with fake `req`/`res`.

```ts
it('401 when a private key is requested with a course_id but no auth', async () => {
  // resolveAuthContextFromRequest throws
  await controller.getSignedMediaUrl({ body: { key: 'video-file/v.mp4', course_id: 'c1' } } as any, res);
  expect(res.status).toHaveBeenCalledWith(401);
});
it('403 when the learner lacks access to that course', async () => {
  // auth ok, checkAccess -> {access:false}, not creator
  expect(res.status).toHaveBeenCalledWith(403);
});
it('mints a signed url when access is allowed', async () => {
  // auth ok, checkAccess -> {access:true}
  expect(body.url).toContain('signed');
  expect(body.expiresIn).toBe(900);
});
it('returns a plain public url for a public key without minting', async () => {
  await controller.getSignedMediaUrl({ body: { key: 'cover-image/a.png' } } as any, res);
  expect(body.expiresIn).toBeNull();
});
```

- [ ] **Step 3: Run to verify both fail** — `npx vitest run utils/signedUrl.test.ts features/file/file.controller.signed-url.test.ts` → FAIL.
- [ ] **Step 4: Implement** `utils/signedUrl.ts`, the controller field/handler/`bucketForKey`, the route, and add the dependency (`npm install @aws-sdk/s3-request-presigner@^3.1079.0`).
- [ ] **Step 5: Run** both test files → PASS.
- [ ] **Step 6: Commit** — `feat(file): access-checked presigned-URL mint endpoint`.

---

### Task 3: Bucket-aware upload / stream / download

**Files:**
- Modify: `features/file/file.controller.ts` (`uploadFile`, `updateFile`, `getFileById`, `getBlobById`)
- Test: `features/file/file.controller.storage.test.ts`

**Interfaces:**
- Consumes: `bucketForKey` (Task 2), `isPublicKey` (Task 1), existing S3 client.
- Produces: no new exports; behaviour changes only.

Changes:
- `uploadFile` / `updateFile`: replace `Bucket: bucketName` (the single default) with `Bucket: this.bucketForKey(objectKey)`, so content lands private, images land public.
- `getFileById`: `Bucket: this.bucketForKey(objectKey)` on both `HeadObjectCommand` and `GetObjectCommand`.
- `getBlobById`: for our-storage values, stop the `axios(fetchUrl)` fetch and instead `GetObjectCommand({Bucket: this.bucketForKey(objectKey), Key: objectKey})`, pipe `Body` to the response, keep the existing `Content-Type`/`Content-Disposition: attachment` and the course access checks. Genuinely external (non-storage) values keep the existing axios + SSRF-allowlist path.

- [ ] **Step 1: Write `features/file/file.controller.storage.test.ts`** — mock `@aws-sdk/client-s3`; capture the command inputs passed to `s3.send`.

```ts
it('uploads a video-file key to the private bucket', async () => {
  // call uploadFile with bucket_name=video-file; assert Upload/PutObject used privateBucketName
});
it('uploads a cover-image key to the public bucket', async () => {
  // assert PutObject used defaultBucketName
});
it('get-blob streams a private document from the private bucket (no axios)', async () => {
  // access allowed; assert GetObjectCommand Bucket === privateBucketName and Body piped
});
```

- [ ] **Step 2: Run to verify it fails** — `npx vitest run features/file/file.controller.storage.test.ts` → FAIL.
- [ ] **Step 3: Implement** the four handler edits.
- [ ] **Step 4: Run** → PASS; also run the whole file suite `npx vitest run features/file utils/fileStorage.test.ts utils/signedUrl.test.ts` → PASS.
- [ ] **Step 5: Commit** — `feat(file): route uploads and streaming to the right bucket`.

---

### Task 4: Full backend suite + typecheck gate

**Files:** none (verification task).

- [ ] **Step 1: Typecheck** — `npm run typecheck` → no errors.
- [ ] **Step 2: Full tests** — `npx vitest run` → PASS (confirm no existing file/permission spec regressed).
- [ ] **Step 3: Lint** — `npx gts lint` on changed files → clean (or `npx gts fix`).
- [ ] **Step 4: Commit** any lint fixes — `chore(file): lint/typecheck pass for private media`.

---

### Task 5: Migration script (public → private content)

**Files:**
- Create: `scripts/migrate-content-to-private-bucket.ts`
- Test: `scripts/migrate-content-to-private-bucket.test.ts`

**Interfaces:**
- Consumes: `isPublicKey` (Task 1), `S3Client`, `config.r2Storage`.
- Produces:
  - `export function shouldMigrate(key: string): boolean` → `!isPublicKey(key)` and key non-empty (the unit-testable predicate).
  - `export async function migrate(opts: { dryRun: boolean }, deps): Promise<{ copied: number; skipped: number; deleted: number; remaining: number }>` — lists the public bucket (paginated), for each key where `shouldMigrate`: `CopyObject` to private → `HeadObject` on private to verify → `DeleteObject` from public; skip when `HeadObject` on private already succeeds (idempotent). `dryRun` logs intended actions and performs none.
  - CLI entry: run `migrate({ dryRun: process.argv.includes('--dry-run') }, …)` when invoked directly; print the summary JSON.

Ordering guarantee under the Review Focus: delete only after a successful destination `HeadObject`.

- [ ] **Step 1: Write `scripts/migrate-content-to-private-bucket.test.ts`**

```ts
it('migrates only content-prefixed keys', () => {
  expect(shouldMigrate('video-file/v.mp4')).toBe(true);
  expect(shouldMigrate('cover-image/a.png')).toBe(false);
  expect(shouldMigrate('')).toBe(false);
});
it('copies and verifies before deleting (order)', async () => {
  // inject a fake s3 recording command order; assert CopyObject + HeadObject(dest) precede DeleteObject(src)
});
it('dry-run performs no writes', async () => {
  // assert no CopyObject/DeleteObject sent
});
```

- [ ] **Step 2: Run to verify it fails** — `npx vitest run scripts/migrate-content-to-private-bucket.test.ts` → FAIL.
- [ ] **Step 3: Implement** the script with `shouldMigrate`, `migrate`, and the CLI guard.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat(scripts): one-time content migration to private bucket`.

---

### Task 6: Frontend mint service

**Files:**
- Create: `src/app/services/api-service/media-url-api.service.ts`
- Test: `src/app/services/api-service/media-url-api.service.spec.ts`

**Interfaces:**
- Consumes: `environment.majesticWarhorseApi`, `HttpClient`, `CommonService.handleError` (mirror `file-download-api.service.ts`).
- Produces:
  - `interface SignedMediaUrl { url: string; expiresIn: number | null; expiresAt: string | null }`
  - `getSignedUrl(req: { key?: string; fileUrl?: string; courseId?: string }): Observable<SignedMediaUrl>` → `POST file/signed-url` with `{ key, fileUrl, course_id: courseId }`.

- [ ] **Step 1: Write the spec** using `HttpTestingController`: asserts a `POST` to `…file/signed-url` with the body carrying `course_id`, and that the returned `url` is surfaced.
- [ ] **Step 2: Run to verify it fails** — `ng test --include='src/app/services/api-service/media-url-api.service.spec.ts' --watch=false` → FAIL.
- [ ] **Step 3: Implement** the service.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat(media): signed-url mint service`.

---

### Task 7: Frontend playback wiring

**Files:**
- Modify: `src/app/pages/course-details/course-details.component.ts`
- Modify: `src/app/pages/course-details/course-details.component.html` (video binding)
- Test: `src/app/pages/course-details/course-details.component.spec.ts`

**Interfaces:**
- Consumes: `MediaUrlApiService.getSignedUrl` (Task 6); existing `activeVideoInfo`, `selectedCourseInfo.id`.
- Produces: a `playbackUrl` field/signal bound in the template.

Behaviour:
- When `activeVideoInfo` changes, call `getSignedUrl({ fileUrl: activeVideoInfo.fileURL, courseId: selectedCourseInfo?.id })` and set `playbackUrl` to the returned `url`. External/public values come back unchanged from the endpoint, so the player's provider detection still works.
- Bind `[videoUrl]="playbackUrl"` instead of `video.fileURL`.
- On a media error from the player, re-mint once (reuse the same call); then surface the existing error. (Covers the Review Focus expiry case.)
- Downloads (`downloadMaterial`) are unchanged — the backend now streams them from the private bucket.

- [ ] **Step 1: Write/extend the spec** — mock `MediaUrlApiService`; assert that selecting a file-mode video triggers a mint with the course id and binds the returned url; assert a single re-mint on a simulated player error.
- [ ] **Step 2: Run to verify it fails** — `ng test --include='src/app/pages/course-details/course-details.component.spec.ts' --watch=false` → FAIL.
- [ ] **Step 3: Implement** the wiring and template binding.
- [ ] **Step 4: Run** → PASS; then `ng lint` on the touched files → clean.
- [ ] **Step 5: Commit** — `feat(course-details): mint signed URL for video playback`.

---

### Task 8: Docs + checklist

**Files:**
- Modify: `majestic-warhorse-backend/docs/OPERATIONS.md`
- Modify: `majestic-warhorse/docs/petaxai-laerning 2.0/MUST_HAVE.md`
- Modify: `majestic-warhorse/docs/superpowers/specs/2026-12-08-private-course-media-design.md` (status → implemented)

- [ ] **Step 1:** `OPERATIONS.md` — document the two-bucket model, `R2_PRIVATE_BUCKET_NAME` / `R2_SIGNED_URL_TTL_SECONDS`, the migration command (`ts-node scripts/migrate-content-to-private-bucket.ts [--dry-run]`) and rollout order, and an R2 versioning note on the private bucket.
- [ ] **Step 2:** `MUST_HAVE.md` — move the P0 "Private course media" row to "Recently completed"; flip §8 "Secure video delivery" and "Private file storage and controlled downloads" to `[x]`; update §13 closing note.
- [ ] **Step 3:** flip the design doc status to `implemented`.
- [ ] **Step 4: Commit** — `docs: record private-media two-bucket model and rollout`.
