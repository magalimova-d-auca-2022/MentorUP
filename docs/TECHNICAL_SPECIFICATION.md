# Technical Specification — DemirBank Employee Learning Platform

**Status:** Proposed target specification based on the supplied bundled prototype and current React/Vite workspace. Current behavior and target requirements are deliberately separated. See [Current Website Analysis](CURRENT_WEBSITE_ANALYSIS.md), [Functional Requirements](FUNCTIONAL_REQUIREMENTS.md), and the related documents in this directory.

## 1. Project description and objectives

Evolve the existing MentorUP dashboard into a secure internal employee learning and orientation platform. Preserve its DemirBank identity and useful existing workflows while replacing demo-only state with governed employee, learning, content, and branch data. The target should help employees understand the bank, complete assigned learning, ask for support, and find approved organizational information.

Primary outcomes: authenticated role-aware access; assigned learning with clear progress; interactive, assessable lessons; accountable content ownership; useful AI support with bank controls; validated maps; transparent ratings; and a shop that cannot imply a real order until fulfillment integration exists.

## 2. Existing website baseline

The repository contains a self-contained bundled original HTML and a React/Vite single-page prototype. Existing visible areas include a dashboard, plan/calendar, training/tests, AI helper, discussion board, maps, mentorship, profile, and DemirStore. Several controls change local React state, but there is no API, backend, authentication, persistence, or production deployment configuration. Existing learning and store data are samples. The original's “map” is an abstract canvas; the current React branch map embeds OpenStreetMap. The current React employee tree and course-detail flow are prototype additions. See the analysis for exact behavior.

## 3. Scope

### In scope

- Employee authentication, role and organizational assignment, profiles, and authorization.
- Role/position-specific course assignment and employee dashboard.
- Video, theory, practical, and interactive course content; checkpoints, final tests, progress, and ratings.
- AI Mentor and per-lesson “Summarize this Lesson with AI” flow.
- Branch map and employee organizational tree.
- Corporate shop catalog, product detail, and safe order workflow.
- HR content administration, analytics, course lifecycle, and approval controls.
- Security, audit, accessibility, responsive behavior, and acceptance tests.

### Out of scope until separately approved

Live CBS transactions; public banking/customer functionality; live payment/checkout; HRIS/identity-provider/CBS integrations not yet specified; automatic employee-performance decisions; and an unsupervised AI that issues policy or financial advice.

## 4. Proposed roles and permissions

Implement authenticated least-privilege RBAC. Role definitions and matrix are in [User Roles and Permissions](USER_ROLES_AND_PERMISSIONS.md). Access must also be scoped by reporting relationship, division, branch, assignment, and content ownership; a role label alone must not expose all employees' records. Proposed roles: New Employee, Branch Employee, Retail Specialist, Department Manager, HR / Training Administrator, and System Administrator. A person may have a job title/position plus a separate platform role; do not conflate them.

## 5. Target user experience

An employee signs in; the platform loads their verified profile, role, department, division, and branch where applicable; the dashboard shows assigned training and progress. The employee opens a course, completes each required lesson format and embedded practice, uses AI help or lesson summary if needed, receives explanatory feedback on questions, passes the configured checkpoint/final assessment, and sees progress update. After course completion, they may rate the course. Maps and shop details are available only according to policy. Full flows are in [User Flows](USER_FLOWS.md).

## 6. Functional requirements

1. **Identity and profile:** use the bank-approved identity source; support employee lifecycle and account deactivation; expose first name, surname, position, department, division, branch, platform roles, and learning summary according to permissions.
2. **Dashboard:** show assigned/overdue/upcoming courses, overall progress, resume lesson, announcements, and relevant shortcuts. Data must be employee-specific and server sourced.
3. **Course catalog:** display title, objective, required/optional status, estimated duration, owner, version, assignment due date, and completion/progress. Enforce prerequisites consistently at API and UI layers.
4. **Lesson page:** provide video, text/image/diagram, practical simulation, and configured interactive activities. Save progress and resume location. Include next/back navigation, lesson list, accessibility, and AI Mentor entry.
5. **Assessment:** support MCQ, true/false, matching, drag/drop, and scenario responses. Configure scoring, attempts, randomization, pass thresholds, feedback, time limits if approved, and stop/final assessments. Do not unlock or award completion until server validation passes.
6. **Progress:** store lesson, module, course, and overall states separately. Percentages use the rules in [Functional Requirements](FUNCTIONAL_REQUIREMENTS.md); report completion separately from grade.
7. **AI Mentor:** answer in lesson/role context with approved source material; summarize on request; explain mistakes and recommend lessons. Display when an answer is AI-generated and provide escalation to a human/contact channel. Detailed behavior is in [AI Mentor Specification](AI_MENTOR_SPECIFICATION.md).
8. **Course ratings:** after course completion, accept 1–5 stars and optional feedback. Store separately from grades and attempts; HR sees aggregates and permission-controlled comments.
9. **Content operations:** version, review, approve, publish, archive, schedule, and audit course assets. Video production workflow is defined in [Functional Requirements](FUNCTIONAL_REQUIREMENTS.md).
10. **Maps:** Branch Map shows verified locations; Employee Map shows only approved org-unit hierarchy until employee access rules and directory integration exist. Exact units are in [UI/UX Requirements](UI_UX_REQUIREMENTS.md).
11. **Shop:** show approved branded products, details, price, and order action. Until inventory/fulfillment exists, action must be labeled a request/demo and must not deduct real points or claim a purchase.
12. **Admin/reporting:** authorized HR can manage assignments, content, course versions, reporting, and ratings. System administrators manage configuration/access, not course quality by default.

## 7. Learning workflow and completion rules

A course contains modules; a module contains ordered lessons; a lesson can contain multiple required learning blocks and activities. Opening content alone does not complete it. A learner marks/finishes the required block or meets video completion criteria; answers formative checks with immediate feedback; revisits failed material as required; and proceeds according to prerequisites. Stop Lessons checkpoint prerequisite knowledge. Final assessment uses a versioned assessment and pass threshold configured by HR/content owner. A failed attempt records the attempt, shows explanations and remediation, then permits another attempt under policy. Completion is recorded only after all required lessons/checkpoints and final assessment pass. Proposed percentages are specified separately; ratings never affect scores.

## 8. AI Mentor requirements

AI must be optional assistance, not an assessment authority. Retrieval must use approved, versioned learning and policy content and honor the employee's authorization. Context may include current course/module/lesson and employee position/assigned learning, but no customer or account data. Cite source lesson/policy where possible; state uncertainty; never fabricate bank procedure. Provide a safe fallback when retrieval is unavailable. Retain prompts only under an approved retention schedule, with audit/privacy notice. See [AI Mentor Specification](AI_MENTOR_SPECIFICATION.md).

## 9. Map and shop

- Branch Map must show Kyrgyzstan geography and selectable verified bank locations in Bishkek, Osh, Jalal-Abad, Talas, Naryn, Karakol, and Cholpon-Ata. City selection returns branch list; branch selection opens address/contact/hours and source/update date. Branch entries are admin-maintainable. The current external map is a prototype; select a bank-approved provider/data feed and preserve attribution/license.
- Employee Map is an expandable/collapsible organization chart: DemirBank → Aurora, Diligent, Head Office, Liverpool → departments supplied by HR. No employee names or management positions until an authoritative directory and visibility rules are approved. Department detail must be HR-approved, versioned, and scoped.
- Shop preserves DemirBank-branded imagery/cards. Product details, price, availability, and terms are admin-maintained. Cart/checkout is future scope; until integrated, use a clearly marked request flow.

## 10. UI/UX and accessibility

Keep current red/white/gray identity, dashboard/card pattern, compact icon-led navigation, and responsive layouts. Improve consistency, not brand direction. Define icons/labels, states, focus behavior, accessible names, keyboard operation, color contrast, loading/error/empty states, mobile navigation, and progress representation in [UI/UX Requirements](UI_UX_REQUIREMENTS.md). All actions must have real behavior or an explicit disabled/demo label.

## 11. Proposed technical architecture

**Current:** React/Vite client only, no business backend. **Target proposal, pending bank architecture approval:** React/Vite web client; bank SSO/OIDC or approved identity broker; backend API with authorization enforced server-side; relational database (e.g., PostgreSQL) for profiles, org units, assignments, progress, assessments, ratings, content metadata, and audit; object storage/CDN approved for video/images; AI orchestration service with retrieval from approved content; integration adapters for HRIS, LMS if any, CBS sandbox only if separately approved, and branch directory. Do not interpret these choices as existing project components.

API operations should be versioned, authenticated, rate-limited, and audit-sensitive. Large media should not be stored in the relational database. Content and course versions must remain reproducible for historical assessment results.

## 12. Data requirements

Core entities: Employee, Role, Permission, OrgUnit, Branch, Course, CourseVersion, Module, Lesson, ContentAsset, Assignment, LessonProgress, Activity, Assessment, Question, Attempt, CourseCompletion, Rating, AIConversation (retention limited), ShopProduct, OrderRequest, and AuditEvent. Key fields and constraints are described in [Functional Requirements](FUNCTIONAL_REQUIREMENTS.md). Use stable IDs, timestamps, status/version, and source-of-truth provenance. Do not seed fabricated real-employee data in production.

## 13. Security and privacy

Require bank-approved authentication, MFA/SSO where applicable, server-side RBAC and row/relationship scope, TLS, encryption at rest, secrets management, CSRF/XSS protections, safe file upload and malware scanning, audit logging, backup/recovery, retention/deletion policy, and least privilege. Restrict employee progress and feedback. AI must use only approved internal content and avoid customer data; review vendor retention/training settings and cross-border processing before use. Map/provider requests may reveal user network metadata; evaluate provider policy. CBS demo must remain isolated from production credentials/data.

## 14. Testing requirements

Before production: unit tests for calculations/permissions; integration tests for identity, assignment, progress, assessment, rating, content publish, map data, and AI retrieval; end-to-end role workflows; responsive/keyboard/screen-reader checks; security and access-control tests; performance/load for video and dashboards; backup/recovery; and user acceptance with HR, branch staff, retail specialists, managers, security, and IT. Demo-only UI must be distinguished from tested production integrations. Current project has no test suite observed.

## 15. Acceptance criteria

- Unauthorized or inactive users cannot access protected content; user sees only allowed profile/progress/management data.
- Assigned courses and resume state match server records across sessions/devices.
- Lesson, module, course, and overall completion percentages follow a published formula and update only after defined requirements pass.
- All configured activity types are keyboard/touch accessible, save attempts, and give deterministic feedback.
- AI responses are grounded in permitted content, context-aware, show source/uncertainty, and have safe fallback; lesson summary includes all five requested elements.
- Ratings are 1–5, optional feedback is separate from scores, and HR reporting is access-scoped.
- Branches/contacts are sourced, editable, timestamped, and markers/details match the approved branch directory.
- Org chart matches the supplied four divisions/departments and reveals no unapproved employee data.
- Shop product details and action wording accurately distinguish request, order, and purchase states.
- Target experience works across approved browsers/mobile and meets agreed accessibility/security criteria.

## 16. Priorities, dependencies, risks, open questions

Roadmap: (0) validate requirements/data/owners/security; (1) identity, profiles, RBAC, org/branch sources; (2) course content model, assignments, progress, tests, HR authoring; (3) maps and approved shop/request flow; (4) AI pilot with approved corpus and privacy review; (5) ratings/analytics, hardening, UAT, rollout. Dependencies: HRIS/identity decision, authoritative roles/org/branch directory, content/video budget, data classification, AI vendor, map provider, and CBS sandbox decision. Risks include stale branch details, unreviewed AI output, employee data exposure, misleading demo states, overcounted progress, content version drift, and external map availability. Open questions are listed in the roadmap and analysis.
