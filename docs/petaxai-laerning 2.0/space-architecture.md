# Implement Multi-Tenant Space Architecture in Majestic Backend

## Objective

Implement a multi-tenant Learning Management System architecture in the existing Majestic Backend repository.

The application must support two types of Learning Spaces:

1. Organization – schools and companies with multiple admins, teachers and students.
2. Creator – independent teachers who publish and sell courses to students globally.

## 1. Architecture boundaries

IAM is a separate, shared authentication and identity platform used by multiple applications.

IAM owns:
- Users
- Organizations
- Authentication
- JWT issuance and validation infrastructure
- Global identity information

Majestic Backend owns:
- Learning Spaces
- Learning-specific memberships and permissions
- Courses and lessons
- Teacher-student relationships
- Enrollments
- Content management
- Classroom
- Assessments
- Billing and marketplace
- AI and RAG

Do not duplicate IAM users or organizations in Majestic.

Use IAM UUIDs as external references.

Do not introduce Learning-specific roles or permissions into IAM.

## 2. Database architecture

Create the following tables in the Majestic database:

### Space management
- learning_spaces
- space_memberships
- space_member_roles (only if required by the existing permission design)
- space_invitations
- space_settings

### Learning management
- courses
- course_categories
- course_modules
- lessons
- lesson_resources
- course_instructors

### Student management
- enrollments
- teacher_students
- student_groups
- group_members
- course_progress
- lesson_progress

### Content and classroom
- media_assets
- documents
- live_sessions
- live_session_participants
- assignments
- submissions
- assessments
- assessment_questions
- assessment_attempts
- certificates

### Billing
- plans
- space_subscriptions
- transactions
- course_purchases
- creator_payouts
- invoices

### AI/RAG
- ai_conversations
- ai_messages
- document_chunks
- ai_usage
- ai_agents
- ai_agent_runs

Every tenant-owned table must contain space_id wherever appropriate.

Use proper foreign keys, indexes, composite constraints and migrations.

## 3. Space architecture

learning_spaces must contain:

- id
- name
- slug
- type (organization / creator)
- iam_organization_id (nullable)
- owner_user_id
- status
- settings
- created_at
- updated_at

Rules:

Organization:
- iam_organization_id is mandatory.
- Must reference an existing IAM organization.
- Initially support one Learning Space per IAM organization.
- Multiple admins, teachers and students.

Creator:
- iam_organization_id must be NULL.
- owner_user_id references the IAM user.
- Independent course publishing and marketplace.
- Supports assistants and moderators.

## 4. IAM integration

Implement an IAM integration module.

- Validate IAM JWT signatures using JWKS/public key.
- Validate issuer, audience and expiration.
- Extract IAM user ID from the sub claim.
- Do not query IAM for every authenticated API request.
- Verify organization ownership/admin authorization when creating organization spaces.
- Support IAM user and organization lifecycle events.
- Implement webhook signature validation and idempotency.

Do not trust user roles or space permissions from frontend JWT claims.

## 5. Space authorization

Implement reusable middleware:

- authenticateUser
- resolveSpaceContext
- requireSpaceMembership
- requirePermission
- requireCourseAccess

The Learning Context must include:

- userId
- spaceId
- spaceType
- roles
- permissions

Every protected resource must be verified against the requested space.

## 6. Access rules

Organization:
- Admin manages teachers and students.
- Teachers manage assigned students and courses.
- Students access permitted enrolled courses.
- teacher_students is supported.

Creator:
- Creator manages courses and content.
- Assistants and moderators have configurable permissions.
- Public catalog supports discovery.
- Enrollment controls access to purchased or free courses.
- teacher_students is not required.

A creator's enrolled students do not automatically become full space members.

## 7. API structure

Implement:

POST /api/v1/spaces/organization
POST /api/v1/spaces/creator
GET /api/v1/my-spaces
GET /api/v1/spaces/:spaceId
PATCH /api/v1/spaces/:spaceId

POST /api/v1/spaces/:spaceId/members
GET /api/v1/spaces/:spaceId/members
POST /api/v1/spaces/:spaceId/invitations

POST /api/v1/spaces/:spaceId/courses
GET /api/v1/spaces/:spaceId/courses
GET /api/v1/spaces/:spaceId/students

GET /api/v1/catalog
GET /api/v1/catalog/:slug
POST /api/v1/courses/:courseId/enroll

## 8. Security

- Implement tenant isolation.
- Add PostgreSQL RLS where applicable.
- Never trust frontend space_id without authorization.
- Validate parent-child tenant consistency.
- Protect AI/RAG retrieval from cross-space data leakage.
- Use signed URLs for private media.
- Implement audit logging.
- Add integration tests for cross-tenant access attempts.

## 9. Repository implementation requirements

Before implementation:

1. Inspect the complete existing Majestic Backend structure.
2. Identify its framework, ORM, database setup and migration system.
3. Inspect the existing IAM integration.
4. Identify existing course, lesson, enrollment and student tables.
5. Identify existing authentication and authorization middleware.
6. Identify existing APIs that must be preserved.
7. Prepare a migration and backward-compatibility plan.

Do not create duplicate modules or tables if equivalent functionality already exists.

Do not rewrite working authentication or unrelated business logic.

Implement incrementally, preserving existing API contracts where possible.

## 10. Deliverables

First provide:
- Current architecture assessment.
- Proposed changes.
- Database ER diagram.
- Migration plan.
- API changes.
- Security considerations.

Then implement Phase 1:
- IAM integration.
- learning_spaces.
- space_memberships.
- Space authorization middleware.
- Organization and creator onboarding.
- Automated tests.

Do not proceed to migrating all existing Learning modules until Phase 1 is reviewed.

Keep the implementation production-ready, modular, maintainable and compatible with the existing repository.