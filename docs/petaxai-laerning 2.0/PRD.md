# Product requirements

Last verified: 2026-12-17.

Summary and entry point. The authoritative, full PRD is [`docs/product_requirements/MAJESTIC_WARHORSE_PRD.md`](../product_requirements/MAJESTIC_WARHORSE_PRD.md); product docs are mapped in [`docs/DOCUMENTATION-INDEX.md`](../DOCUMENTATION-INDEX.md). This file does not restate those — it orients and links. Where this disagrees with `docs/`, `docs/` wins.

**Learning 2.0 tenancy and roles:** [`space-architecture.md`](./space-architecture.md), journeys in [`USER_FLOWS.md`](./USER_FLOWS.md).

## What it is

A white-label learning / course platform. An **organization** creates an organization account, brands the app, and governs teachers and students. **Teachers** may work **under an organization** (after approval) or **independently** without an org. **Students** learn from public and private courses globally, pay where required, and may optionally study under a specific teacher after approval. The same person can be **teacher and student** at once in different or the same contexts.

## Users and affiliations

One IAM identity; multiple **affiliations** (not one global role):

| Affiliation | Responsibilities | Gating |
| ----------- | ---------------- | ------ |
| **Organization / admin** | Branding, directory, approve teachers & students, roles & access matrix, org courses | Org admin role (approved) in Logic |
| **Org teacher** | Create **public or private** courses in the org; manage assigned students | User **requests** teacher → **org admin approves** |
| **Independent teacher** | Create **public or private** courses without an org; global catalog | Creator learning space (no org approval to teach) |
| **Org student** | Org roster, assigned teachers, org-visible courses | Register/invite; org may approve roster |
| **Casual learner** | Browse **all public** courses (any org or indie); access **private** via **payment** when applicable | Catalog + enroll/pay |
| **Teacher’s student** | Courses from a specific teacher | **Teacher approves** `teacher_students` (or equivalent) |

**Multi-role:** A user may be org teacher **and** org student in the same organization; org teacher in Org A and student in Org B; independent teacher and casual learner concurrently. A student may later become a teacher (org or independent) without losing learner history.

Org membership and learning roles are resolved in **Logic** (`user_roles`); IAM provides identity and organization accounts only. See [`space-architecture.md`](./space-architecture.md).

## Course access (requirements)

| Visibility | Who can access (target) |
| ---------- | ------------------------ |
| **Public + free** | Any eligible signed-in user (catalog policy) |
| **Public + paid** | After successful payment/enrollment |
| **Private** | Org rules, approved teacher–student link, and/or **paid** enrollment—never open by default |

Organizations and independent teachers both publish courses with `public` / `private` visibility.

## Core modules (built)

- **Courses** — list by role, upload with chapters/files, course detail + progress status, ratings; **access** public/private (Logic).
- **Roster & approvals** — teachers/students directory, invite, approve pending, assign teachers to students.
- **Assessments** — questionnaire authoring, student answer submission and retry, teacher feedback.
- **Library** — course/file browsing (Drive-style). PRD: [`docs/product_requirements/LIBRARY_MODULE_PRD.md`](../product_requirements/LIBRARY_MODULE_PRD.md).
- **AI mode** — chat study assistant with streaming (SSE) answers, citations, conversation history. The frontend calls Logic, which proxies Shared AI.
- **Branding** — per-organization app name, logo, favicon, theme colours, applied at runtime.
- **Settings / account** — profile, org settings, customise app, **Roles and access** (capability matrix).

## Planned (Learning 2.0)

- **Creator spaces** and **global catalog** for independent teachers.
- **Editable** org capability matrix (Settings).
- **Payment-gated** private course access end-to-end.
- **Space-scoped** tenancy (`learning_spaces`) — see implementation phases in [`space-architecture.md`](./space-architecture.md).

## Scope framing

The product docs distinguish a **Class MVP** from a fuller **Gold** scope, and track **planned** work (multi-programme kernel, Sunday school + mentorship, course-file RAG) that is not yet built. Treat anything marked *planned* as vision, not current behavior; prefer the code under `src/` as the truth for what ships today. Phase checklist: [`docs/product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md`](../product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md).

## End goal (do not deviate)

A branded, role-aware Angular learning app over the IAM + Logic backends and Supabase auth, following the mandatory `component → facade → store → effect → *-api.service` data flow and the design system. New work extends this; it does not re-platform it.