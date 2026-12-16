# Learning spaces, tenancy, and org permissions

Last verified: 2026-12-17.

**Audience:** Engineers working on PetaxAI Learning (Majestic Warhorse).

**Repos:**

| Repo | Role |
|------|------|
| `majestic-warhorse` | Angular SPA — settings, People, courses, library, AI mode |
| `majestic-warhorse-backend` | Logic API — courses, roster, RBAC, library, chat proxy |
| `IAM` | Login, users, organizations, JWT issuance (no learning roles) |
| `ai-service` | RAG and LLM (Logic-only; never called from the browser) |

**Related docs:** [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`USER_FLOWS.md`](./USER_FLOWS.md), Logic as-built [`../service_architecture/LEARNING_ARCHITECTURE.md`](../service_architecture/LEARNING_ARCHITECTURE.md) (canonical copy in backend repo: `majestic-warhorse-backend/docs/LEARNING-ARCHITECTURE.md`).

---

## Objective

Evolve the existing Majestic stack into a **multi-tenant learning platform** with two space types:

1. **Organization** — schools and companies (IAM org → one learning space initially), with org admins, teachers, and students.
2. **Creator** — independent educators who publish and sell courses globally, with assistants and moderators.

The design must **fit what is already shipped**: org-scoped courses and roster, RBAC tables in Logic, and a read-only **role capability matrix** in Settings. It must also support the Learning 2.0 direction: **org admins toggle capabilities per role** (checkbox matrix + save) without moving learning permissions into IAM.

---

## Identity and affiliation model (product requirements)

One **IAM user** is a single identity. That person may hold **several affiliations at once**; roles are **contextual** (per organization, per creator space, or global catalog browsing)—not a single global label.

### Actor types

| Actor | Meaning | How they are created |
|-------|---------|----------------------|
| **Organization account** | School/company in IAM + learning space (`type = organization`) | Org signup in IAM; org admin manages the space |
| **Org admin** | Manages people, approvals, branding, capability matrix | `user_roles.role_code = org_admin` (approved) in that org |
| **Org teacher** | Creates courses **inside** the organization | User **requests** teacher on org roster → **org admin approves** → `user_roles` teacher + `approved` |
| **Independent teacher** | Creates courses **without** an organization | **Creator** learning space (`iam_organization_id` NULL); no org approval required to teach |
| **Org student** | Learns within org rules (roster, assignments) | Register/request → org may approve roster status |
| **Casual learner** | Browses catalog, public courses, paid private courses | No org roster required; enroll/pay where allowed |
| **Teacher’s student** | Formal link to a specific teacher | `teacher_students` (or equivalent); **teacher approves** request to study under them |

### Multi-role rules (same user)

- A user may be **org teacher and org student** in the **same organization** (Logic already allows multiple `user_roles` rows per org).
- A user may be **org teacher in Org A**, **student in Org B**, and **independent teacher** in a creator space concurrently.
- A **student** may later **become a teacher** (org path with approval, or independent creator path) without deleting their learner history.
- **Org admin** is an org-scoped role; it does not replace IAM org ownership records—learning admin powers live in Logic RBAC.

### Organization vs independent teacher

```mermaid
flowchart TD
  Start[IAM user wants to teach] --> Branch{Under an organization?}

  Branch -->|Yes| Req[Request teacher role on org roster]
  Req --> Pend[user_roles status pending]
  Pend --> OrgDec{Org admin approves?}
  OrgDec -->|Yes| OrgT[Approved org teacher]
  OrgDec -->|No| NotOrgT[Not an org teacher]

  Branch -->|No| Indie[Open or join creator learning space]
  Indie --> IndT[Independent teacher]

  OrgT --> CO[Create org courses public or private]
  IndT --> CI[Create indie courses public or private]
  NotOrgT --> Other[May still be student indie teacher elsewhere]
```

### Course visibility and access

Organizations and teachers (org or independent) publish courses with:

- **`access`:** `public` | `private` (Logic: `courses.access`)
- **`price_model`:** `free` | `paid` (Logic: `add_course_pricing.sql`)

```mermaid
flowchart TD
  Open[Learner opens course] --> Vis{course.access}

  Vis -->|public| Pub[Public catalog]
  Pub --> Free[Free public: access without payment]
  Pub --> PaidPub[Paid public: pay or enroll to access]

  Vis -->|private| Priv{Grant access?}
  Priv --> Pay[Paid enrollment confirmed]
  Priv --> Org[Org member plus org or assignment rules]
  Priv --> TS[Approved teacher_students link to publisher]
  Priv --> Deny[Denied]

  Pay --> OK[Access granted]
  Org --> OK
  TS --> OK
```

**Product intent (target behavior):**

| Learner situation | Public courses | Private courses |
|-------------------|----------------|-----------------|
| Anyone (signed in or per catalog policy) | All **public** courses from **any org or independent teacher** (subject to free vs paid) | Only if **payment** succeeds or other grant below |
| Casual student (no teacher link) | Browse/enroll on public catalog | Pay where course is paid private |
| Student of a specific teacher | Public + teacher’s offerings as catalog allows | Private when **teacher approved** the relationship and course rules allow |
| Org student | Public + org policy + assigned teachers (`course.view_assigned`) | Org-private courses per roster and assignments |

Server must enforce grants; the UI must not rely on JWT role alone.

### Ecosystem map

```mermaid
flowchart TB
  subgraph identity [Single IAM user]
    U[IAM User]
  end

  subgraph org_path [Organization path]
    O[IAM Organization]
    LS_O[Learning space organization]
    OA[Org admin]
    O --> LS_O
    U --> OA
  end

  subgraph indie_path [Independent teacher path]
    LS_C[Learning space creator]
    IT[Independent teacher]
    U --> IT
    IT --> LS_C
  end

  subgraph courses [Courses]
    C_Org[Org courses public or private]
    C_Ind[Indie courses public or private]
    LS_O --> C_Org
    LS_C --> C_Ind
  end

  subgraph learners [Relationships]
    UR[user_roles teacher student org_admin]
    TS[teacher_students]
    EN[enrollments payments]
    LS_O --> UR
    U --> UR
    U --> TS
    U --> EN
  end
```

### Entity relationships (compact)

```mermaid
erDiagram
  IAM_USER ||--o{ USER_ROLES : holds
  IAM_ORG ||--o{ USER_ROLES : scopes
  IAM_ORG ||--|| LEARNING_SPACE_ORG : maps_to
  IAM_USER ||--o| LEARNING_SPACE_CREATOR : owns

  LEARNING_SPACE_ORG ||--o{ COURSE : publishes
  LEARNING_SPACE_CREATOR ||--o{ COURSE : publishes

  COURSE {
    enum access "public private"
    enum price_model "free paid"
  }

  IAM_USER ||--o{ TEACHER_STUDENTS : as_teacher
  IAM_USER ||--o{ TEACHER_STUDENTS : as_student
  IAM_USER ||--o{ ENROLLMENT : enrolls_or_pays

  USER_ROLES {
    uuid organization_id
    uuid user_id
    string role_code
    string status "pending approved"
  }
```

### Implementation notes vs today

| Requirement | Built today | Gap |
|-------------|-------------|-----|
| Org creates public/private courses | `courses.access`, org-scoped create | Enforce `course.create` on API |
| Org approves teacher requests | Approve teacher/student APIs, `user_roles.status` | Request-to-teach UX may need explicit “pending teacher” flow |
| Independent teacher without org | Planned creator space | Creator onboarding + catalog APIs (Phase 3) |
| Global public catalog | Partial (org-scoped listing) | `GET /catalog`, cross-space discovery |
| Pay for private access | `price_model`, payment intents script | End-to-end enroll + gate content |
| Teacher approves student link | `teacher_students` routes | Approval gate + student-initiated request UX |
| Teacher + student same user | DB allows multiple roles per org | UI context switchers |

See [`USER_FLOWS.md`](./USER_FLOWS.md) for journey-level steps.

---

## System context

```mermaid
flowchart TB
  subgraph browser [Browser]
    SPA[Angular SPA majestic-warhorse]
  end

  subgraph identity [Identity]
    Supabase[Supabase OAuth PKCE]
    IAM[IAM API JWT users orgs billing]
  end

  subgraph logic [Learning Logic]
    BE[majestic-warhorse-backend]
    PG[(PostgreSQL)]
  end

  subgraph ai [Shared AI]
    AIS[ai-service FastAPI]
  end

  SPA --> Supabase
  SPA -->|Bearer + x-app-id| IAM
  SPA -->|Bearer| BE
  BE --> PG
  BE -->|service secret app_id| AIS
  BE -.->|roster status sync optional| IAM
```

**Trust rule:** The browser never calls `ai-service` directly. Learning **roles and permissions** are resolved in Logic from the database after JWT proves **who** the user is (IAM `user_id` / `sub`). Do not treat JWT `role` or permission lists as the security boundary.

---

## Current state vs target (summary)

| Area | Today (as built) | Target (this document) |
|------|------------------|-------------------------|
| Tenant key | `organization_id` (IAM org UUID) on courses, roster, files | **`space_id`** on tenant-owned rows; org spaces link `iam_organization_id` |
| Space types | Implicit “organization login” only | Explicit `learning_spaces.type`: `organization` \| `creator` |
| Roles | `user_roles`: org + user + `org_admin` / `teacher` / `student` + roster `status` | Same semantics via **`space_memberships`** (name may change in migration) |
| Permission catalog | Global `permissions` + `role_permissions` (seeded) | **Platform defaults** + optional **`space_role_permission_overrides`** per org space |
| Capability matrix UI | Read-only (`OrgPermissionsComponent`, `GET /user-role/capability-matrix`) | Editable for org admins; **People** still assigns *who* has which role |
| API authz | JWT on library/chat; most course/roster routes lack permission middleware | **`requirePermission`** on all protected writes; space context on every tenant route |
| Creator marketplace | Not implemented | Catalog, enroll, payouts (later phase) |

Incremental delivery: ship **enforcement + org matrix overrides** on `organization_id` first if needed, then bind the same model to `space_id` during Phase 1 spaces.

---

## Architecture boundaries

### IAM owns

- Users, organizations (identity records)
- Authentication and JWT issuance
- Account-level status used for roster sync (optional strict mode)

### Majestic Backend owns

- Learning spaces and memberships
- Learning-specific roles, permissions, and **effective** capability sets per space
- Courses, chapters, enrollments, teacher–student links, assessments, library metadata
- Org branding, dashboard aggregates
- Chat persistence and proxy to Shared AI
- Billing / marketplace for creator spaces (phased)

### Do not

- Duplicate IAM users or orgs as authoritative tables in Logic (store **UUID references** only).
- Add learning role codes or permission matrices to IAM.
- Trust `space_id` or `organization_id` from the client without membership checks.

### Frontend owns

- Presentation, optimistic UI, capability-based **UI gating** (hide/disable actions)
- Calls Logic and IAM only through `*-api.service` → effects → facades

Server enforcement is mandatory; UI gating alone is insufficient (see backend LEARNING-ARCHITECTURE §6).

---

## Roles, permissions, and the capability matrix

### Concepts

| Concept | Meaning | Where it lives |
|---------|---------|----------------|
| **Role** | Job in the space: `org_admin`, `teacher`, `student` (org); owner, assistant, moderator (creator) | Catalog: `app_roles`; assignment: `user_roles` → later `space_memberships` + role |
| **Permission / capability** | Atomic action, e.g. `course.create`, `roster.approve` | `permissions` catalog |
| **Platform default** | Which roles get which permissions globally | `role_permissions` (seed in `scripts/add_rbac_tables.sql`) |
| **Space override** | Org admin grants or revokes a capability for a role **in their space** | New: `space_role_permission_overrides` (or org-scoped table until `space_id` exists) |
| **Effective permissions** | `defaults ∪ overrides − denials` (exact merge rule must be fixed in implementation) | Computed in Logic per `(space_id, user_id)` from roles + overrides |

### Two admin workflows (do not merge in UX)

```mermaid
flowchart LR
  subgraph people [People / Directory]
    A[Org admin] --> B[Assign user to role]
    B --> C[user_roles / space_membership]
  end

  subgraph matrix [Settings - Roles and access]
    D[Org admin] --> E[Toggle capability per role]
    E --> F[space_role_permission_overrides]
  end

  C --> G[Effective access for user]
  F --> G
```

1. **People screen** — assign **which role** a person holds (`teacher`, `student`, …), approve roster status.
2. **Role capability matrix** — configure **what each role can do** in this organization (checkboxes + Save).

Platform copy for read-only MVP: *“Assign roles on the People screen.”* After overrides ship: *“Toggle permissions per role; assign people on People.”*

### Default capability matrix (organization spaces)

Matches seeded Logic permissions today (Settings matrix is read-only until overrides exist):

| Capability | org_admin | teacher | student |
|------------|:---------:|:-------:|:-------:|
| Manage assignments | ✓ | ✓ | — |
| Create courses | ✓ | ✓ | — |
| View all org courses | ✓ | ✓ | — |
| View assigned courses | ✓ | — | ✓ |
| Approve roster | ✓ | — | — |
| Register on roster | ✓ | ✓ | ✓ |
| View roster | ✓ | ✓ | ✓ |

Learning 2.0 design mocks add capabilities (impersonation, assessments, white-label). Add them to the **`permissions` seed** and enforcement points before showing them in the matrix.

### Suggested override rules (product)

- Only members with `org_admin` (or explicit `permissions.manage` capability) may PATCH the matrix.
- Prevent removing the last `roster.approve` holder from all org admins (lockout guard).
- Optional: org_admin role always retains a minimal “break glass” set unless platform policy forbids customization.
- Audit every matrix change (Settings audit log section).

---

## Learning space model

### `learning_spaces` (target)

| Column | Notes |
|--------|--------|
| `id` | Primary tenant id for new code |
| `name`, `slug` | Display and creator catalog URLs |
| `type` | `organization` \| `creator` |
| `iam_organization_id` | Required for `organization`; NULL for `creator` |
| `owner_user_id` | IAM user; creator owner or bootstrap admin |
| `status`, `settings` | JSON for feature flags, billing tier |
| timestamps | |

**Organization rules**

- One learning space per IAM organization (phase 1).
- `iam_organization_id` must exist in IAM when the space is created.
- Members: admins, teachers, students via memberships + roles.

**Creator rules**

- No IAM organization row required.
- Owner manages catalog; enrolled students are **not** full space members unless invited.
- Assistants/moderators: separate role catalog and optional override matrix.

### Migration from today

Existing rows use `organization_id` = IAM org UUID. Phase 1 migration:

1. Insert `learning_spaces` row per distinct `organization_id` on courses / `user_roles`.
2. Set `learning_spaces.iam_organization_id` = that UUID.
3. Add nullable `space_id` to tenant tables; backfill from join on `organization_id`.
4. Dual-read `organization_id` and `space_id` during transition; then deprecate `organization_id` on new writes.

Do **not** recreate tables that already exist (`courses`, `chapters`, `user_roles`, `teacher_students`, `files`, …). Extend and rename only where the ER diagram below shows gaps.

---

## Authorization pipeline (target)

Every protected Logic request should follow this flow:

```mermaid
sequenceDiagram
  participant SPA as Angular SPA
  participant BE as Logic API
  participant DB as PostgreSQL

  SPA->>BE: Request + Bearer JWT + x-app-id
  BE->>BE: authenticateUser verify JWT signature issuer exp
  BE->>BE: Extract userId from sub
  BE->>BE: resolveSpaceContext spaceId from route header or active org mapping
  BE->>DB: Membership roles status for userId spaceId
  BE->>DB: Effective permissions roles plus overrides
  BE->>BE: requirePermission e.g. course.create
  BE->>BE: Resource check course.space_id equals context.spaceId
  BE->>DB: Query or mutate
  BE->>SPA: Response
```

### Middleware / helpers (backend)

| Step | Responsibility |
|------|----------------|
| `authenticateUser` | Validate IAM JWT; set `userId` |
| `resolveSpaceContext` | Map route `spaceId` or org picker selection to `learning_spaces.id`; reject unknown space |
| `requireSpaceMembership` | User has active membership (and roster `approved` where applicable) |
| `requirePermission(code)` | Effective permissions include `code` |
| `requireCourseAccess` | Enrollment, instructor, or `course.view_*` as appropriate |

### Learning context (per request)

```ts
// Illustrative shape — implement in backend context module
interface LearningContext {
  userId: string;
  spaceId: string;
  spaceType: 'organization' | 'creator';
  roleCodes: string[];
  permissions: string[]; // effective capability codes
}
```

Frontend may call `GET /user-role/permissions` (or space-scoped successor) for **UI only**; every write must re-check on the server.

---

## Access rules by space type

### Organization

- **Org admin** manages people, roster approvals, matrix overrides, branding (capability-gated).
- **Org teacher** (roster status **approved** only) creates **public or private** courses in the org space.
- **Org student** sees assigned-teacher feeds (`course.view_assigned`), org policy, and enrollments.
- A member may hold **teacher and student** roles in the same org; effective permissions are the **union** of capabilities for all approved roles (exact merge rule to implement in Logic).
- `teacher_students` scopes formal teacher↔student links (scoped by `space_id` / `organization_id`).

### Creator (independent teacher)

- **Owner** publishes **public or private** courses to the global catalog (no IAM organization).
- **Assistants/moderators**: configurable permissions (subset of owner capabilities).
- Casual learners access **public** courses without being space members; **private** courses via pay and/or owner-defined enroll rules.
- **`teacher_students`** is optional: use when an independent teacher requires **approval** before a learner joins their private cohort (product parity with “student of this teacher”).
- Enrolled/paying learners are **not** automatically full space members with admin powers.

---

## Key workflows

### 1. Sign-in and context selection

```mermaid
flowchart TD
  Start[User opens app] --> Login[Login via Supabase / IAM]
  Login --> Session[Session slice: token user org]
  Session --> OrgPicker{Organization login?}
  OrgPicker -->|Yes| Pick[Org picker / active org]
  OrgPicker -->|No| UserCtx[Personal / creator context later]
  Pick --> Map[Resolve learning_space_id from iam_organization_id]
  Map --> Shell[Dashboard shell routes]
```

Angular: `session` facade + `HeaderInterceptors` attach Bearer and `x-app-id`. Post-login workflow (`PostLoginWorkflowService`) orchestrates org picker and roster gates.

### 2. Approve teacher or student (roster)

```mermaid
sequenceDiagram
  participant Admin as Org admin UI
  participant BE as Logic
  participant IAM as IAM optional

  Admin->>BE: PUT approve teacher/student
  BE->>BE: requirePermission roster.approve
  BE->>BE: Verify space membership admin
  BE->>DB: Update user_roles status approved
  BE-->>IAM: Sync roster status if configured
  BE->>Admin: OK
```

### 3. Org admin saves capability matrix

```mermaid
sequenceDiagram
  participant UI as Settings Roles and access
  participant Facade as UserRoleFacade
  participant BE as Logic
  participant DB as PostgreSQL

  UI->>Facade: loadCapabilityMatrix spaceId
  Facade->>BE: GET capability-matrix?spaceId=
  BE->>DB: defaults plus overrides
  BE->>Facade: matrix
  Facade->>UI: render checkboxes
  UI->>Facade: saveCapabilityMatrix changes
  Facade->>BE: PATCH capability-matrix
  BE->>BE: requirePermission permissions.manage
  BE->>DB: Upsert overrides audit log
  BE->>Facade: updated matrix
```

Until PATCH exists, keep UI read-only and label *“Set by the platform.”*

### 4. Create course (organization space)

```mermaid
flowchart LR
  T[Teacher] --> UI[Course upload]
  UI --> F[Courses facade]
  F --> BE[POST course save]
  BE --> P{requirePermission course.create}
  P -->|deny| E403[403]
  P -->|allow| S[Set space_id created_by]
  S --> DB[(courses)]
```

### 5. Creator catalog enroll (future)

```mermaid
flowchart TD
  Visitor[Authenticated user] --> Cat[GET /catalog/:slug]
  Cat --> Buy[Free or purchase]
  Buy --> Enroll[POST enroll]
  Enroll --> Erow[(enrollments)]
  Erow --> Access[requireCourseAccess on content APIs]
```

Enrolled learners do not automatically receive `space_memberships` with moderator powers.

---

## Data architecture

### Reuse existing Logic tables (do not duplicate)

Already present (see `scripts/add_rbac_tables.sql`, `add_organization_scoping.sql`, file/chat scripts):

- RBAC: `modules`, `permissions`, `app_roles`, `role_permissions`, `user_roles`
- Learning: `courses`, `chapters`, `course_chapters`, `teacher_students`, `questions`, `answers`, …
- Content: `files`, `course_files`, `document_chunks`, `conversations`, `messages`
- Branding: `organization_branding`

### New or extended (phased)

| Group | Tables | Notes |
|-------|--------|--------|
| Spaces | `learning_spaces`, `space_memberships`, `space_invitations`, `space_settings` | Membership absorbs org-scoped `user_roles` semantics |
| RBAC overrides | `space_role_permission_overrides` | `(space_id, role_id, permission_id, granted boolean)` |
| Overrides legacy path | `organization_role_permission_overrides` | Optional interim if matrix ships before `space_id` backfill |
| Learning extensions | `enrollments`, `course_modules`, `lessons`, assessments, certificates, … | Per Learning 2.0 PRD; add `space_id` when introduced |
| Billing | `space_subscriptions`, `course_purchases`, … | Creator phase |

### ER diagram (core tenancy + RBAC)

```mermaid
erDiagram
  learning_spaces ||--o{ space_memberships : has
  app_roles ||--o{ space_memberships : role
  learning_spaces ||--o{ space_role_permission_overrides : customizes
  app_roles ||--o{ space_role_permission_overrides : for_role
  permissions ||--o{ space_role_permission_overrides : permission
  app_roles ||--o{ role_permissions : default_grants
  permissions ||--o{ role_permissions : default_grants

  learning_spaces ||--o{ courses : contains
  learning_spaces ||--o{ teacher_students : scopes

  learning_spaces {
    uuid id PK
    string type
    uuid iam_organization_id FK_optional
    uuid owner_user_id
  }

  space_memberships {
    uuid space_id FK
    uuid user_id
    uuid role_id FK
    roster_status status
  }

  space_role_permission_overrides {
    uuid space_id FK
    uuid role_id FK
    uuid permission_id FK
    boolean granted
  }
```

Every tenant-owned table should eventually include `space_id` FK to `learning_spaces`.

---

## API structure

### Preserve (compatibility)

Existing Logic routes under `/course`, `/teachers`, `/students`, `/user-role`, `/file`, `/chat`, `/branding`, … remain until versioned successors exist. Frontend `docs/API_DOCUMENTATION.md` in this repo tracks the contract.

### User-role (evolution)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/user-role/capability-matrix` | Today: global defaults. Target: `?space_id=` **effective** matrix |
| PATCH | `/user-role/capability-matrix` | **New:** org admin saves overrides for a space |
| GET | `/user-role/permissions` | Effective permissions for current user in org/space |
| GET/POST | `/user-role/get`, assign, approve, … | Unchanged semantics; add authz middleware |

### Spaces (new versioned surface)

Implement under `/api/v1/spaces` when Phase 1 lands:

- `POST /api/v1/spaces/organization`, `POST /api/v1/spaces/creator`
- `GET /api/v1/my-spaces`, `GET/PATCH /api/v1/spaces/:spaceId`
- `POST/GET /api/v1/spaces/:spaceId/members`, `POST .../invitations`
- Nested: `.../courses`, `.../students`
- Public: `GET /api/v1/catalog`, `GET /api/v1/catalog/:slug`, `POST /api/v1/courses/:courseId/enroll`

Prefer gradual introduction: spaces CRUD first, then migrate course list/create to space-scoped paths.

---

## Frontend touchpoints (`majestic-warhorse`)

| Feature | Path | Store / facade |
|---------|------|----------------|
| Roles and access | Settings → `permissions` tab | `UserRoleFacade`, `OrgPermissionsComponent` |
| People / roster | Directory, approval | `teachers`, `students`, `userRole` slices |
| Org-only settings | Branding, categories, audit | `canManageBranding` → migrate to capability checks |
| HTTP | All APIs | `HeaderInterceptors`, `session` slice |

**Data flow (mandatory):** `component → facade → store → effect → *-api.service → API`.

When the matrix becomes editable: local `signal()` for dirty grid state; save dispatches through facade; on success refresh effective permissions for session if needed.

---

## IAM integration (backend)

- Validate IAM JWT (JWKS or shared secret per environment config).
- Extract `user_id` from `sub` (and validate `x-app-id` = Majestic application id).
- Do not call IAM on every request; optional webhook/idempotent sync for user/org lifecycle.
- When creating an **organization** space, verify the caller is allowed to act for that IAM org (org admin in IAM or existing Majestic admin assignment).
- Roster approve/suspend: keep optional `iamClient` sync (`rosterStatusToIam`).

---

## Security checklist

- Tenant isolation: all queries filter by `space_id` (or transitional `organization_id`).
- Never trust client-supplied tenant id without membership.
- Enforce permissions on **writes** and sensitive reads (course by id, roster, matrix PATCH).
- RAG / `document_chunks`: filter by `app_id` + `organization_id` / `space_id` on retrieval.
- Signed URLs for private media; audit matrix and roster changes.
- Integration tests: cross-space and cross-org access must fail.
- PostgreSQL RLS: evaluate after middleware is correct (optional hardening).

---

## Implementation phases

### Phase 0 — Harden what exists (recommended before big bang)

- Enable JWT + `requirePermission` on course, roster, assignment, and branding routes.
- Align permission codes with UI matrix rows.
- Document effective permission computation (defaults only).

### Phase A — Org capability overrides (can run on `organization_id`)

- Table for overrides keyed by org (or space if ready).
- `GET`/`PATCH capability-matrix with effective merge.
- Editable matrix UI + audit log entry.
- Still map org → single implicit space.

### Phase 1 — Learning spaces foundation

- `learning_spaces`, `space_memberships`, invitations.
- `resolveSpaceContext` + membership middleware.
- Organization/creator onboarding APIs.
- Backfill `space_id`; dual-write period.

### Phase 2 — Migrate modules

- Courses, files, library, chat, teacher_students, AI scopes: primary key tenant = `space_id`.
- Deprecate org-only query params on new endpoints.

### Phase 3 — Creator catalog and billing

- Catalog, enrollments, purchases, payouts.
- Creator role matrix (assistant/moderator).

Do **not** migrate every learning module until Phase 1 is reviewed. Do **not** duplicate modules that already work in `features/` and `routes/`.

---

## Deliverables checklist (engineering)

Before coding Phase 1 at scale:

1. Current architecture assessment — use backend `LEARNING-ARCHITECTURE.md`.
2. ER diagram and migration SQL in `scripts/` (manual migrations remain source of truth).
3. API delta list (this doc + `API_DOCUMENTATION.md`).
4. Security test plan (cross-tenant cases).
5. Frontend facade/API updates for space picker and matrix PATCH.

---

## Repository implementation requirements

1. Inspect Express layout: `routes/`, `features/user-role/`, `middleware/auth.ts`, `services/iamClient.ts`.
2. Reuse `features/user-role` for matrix and assignments; extend do not fork.
3. Preserve existing API contracts where possible; version under `/api/v1` for new surfaces.
4. Angular: extend `store/user-role` and `user-role-api.service.ts`; do not call API from components.
5. Keep learning RBAC out of IAM.

Implementation should stay production-ready, modular, and incremental.