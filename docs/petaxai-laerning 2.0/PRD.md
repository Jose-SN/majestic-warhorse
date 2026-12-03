# Product requirements

Summary and entry point. The authoritative, full PRD is [`docs/product_requirements/MAJESTIC_WARHORSE_PRD.md`](docs/product_requirements/MAJESTIC_WARHORSE_PRD.md); product docs are mapped in [`docs/DOCUMENTATION-INDEX.md`](docs/DOCUMENTATION-INDEX.md). This file does not restate those — it orients and links. Where this disagrees with `docs/`, `docs/` wins.

## What it is

A white-label learning / course platform. An **organization** signs up, brands the app, and invites teachers and students. Teachers publish courses (chapters, video/document files) and assessments; students learn, track progress, submit answers, and get AI help.

## Users

| Role | Does |
| ---- | ---- |
| Organization / admin | Branding, directory of teachers & students, approvals, settings |
| Teacher | Upload/edit courses, build assessments, review student answers, feedback |
| Student | Browse assigned + public courses, watch/read, rate progress, submit assessments, AI study mode |

Roles and org membership come from the IAM backend; a user may need the org picker after login. See [USER_FLOWS.md](USER_FLOWS.md).

## Core modules (built)

- **Courses** — list by role, upload with chapters/files, course detail + progress status, ratings.
- **Roster & approvals** — teachers/students directory, invite, approve pending, assign teachers to students.
- **Assessments** — questionnaire authoring, student answer submission and retry, teacher feedback.
- **Library** — course/file browsing (Drive-style). PRD: [`docs/product_requirements/LIBRARY_MODULE_PRD.md`](docs/product_requirements/LIBRARY_MODULE_PRD.md).
- **AI mode** — chat study assistant with streaming (SSE) answers, citations, conversation history. The frontend calls Logic, which proxies Shared AI.
- **Branding** — per-organization app name, logo, favicon, theme colours, applied at runtime.
- **Settings / account** — profile, org settings, customise app.

## Scope framing

The product docs distinguish a **Class MVP** from a fuller **Gold** scope, and track **planned** work (multi-programme kernel, Sunday school + mentorship, course-file RAG) that is not yet built. Treat anything marked *planned* as vision, not current behavior; prefer the code under `src/` as the truth for what ships today. Phase checklist: [`docs/product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md`](docs/product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md).

## End goal (do not deviate)

A branded, role-aware Angular learning app over the IAM + Logic backends and Supabase auth, following the mandatory `component → facade → store → effect → *-api.service` data flow and the design system. New work extends this; it does not re-platform it.
