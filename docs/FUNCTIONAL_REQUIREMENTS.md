# Functional Requirements

Labels: **Existing** means visible or behavior is present in inspected prototype code; **Proposed** means a new requirement, not currently implemented. Demo interactions are not production integrations.

## 1. Dashboard and profile

- **Existing:** local dashboard cards show a static employee greeting, progress count, next training, points, and links. Profile is a static example. No login or database.
- **Proposed:** load profile and assignments from authenticated APIs; show overall progress %, required/optional status, due dates, overdue notices, resume course, recently completed items, and relevant org/branch information. Profile fields: first name, last name, position, department, division, branch if applicable, platform role(s), learning progress, completed courses. Provide privacy-scoped employee view and admin/manager views.

## 2. Training catalog and lesson

- **Existing:** four sample modules. The original bundle contains three lesson blocks per module, seen-state and a two-option checkpoint. Current React has module cards, video/theory/CBS demo tabs, format progress in local component state, and a stop test. Current lesson materials and video are illustrative.
- **Proposed:** each module detail displays title, summary, objectives, owner, version, estimated duration, prerequisites, lesson navigation, progress, next/previous actions, and format icons. Resume the last unfinished lesson. Keep lessons ordered where configured; allow HR to make a module optional or assign role-specific learning.
- **Video:** stream approved video with captions/transcript, playback controls, completion rule (e.g. watched threshold plus any required check), retry/resume, and asset version. Do not count opening the page as completion.
- **Theory:** render structured text, steps, images/diagrams, definitions, references, and accessible alt text. Save scroll/section state if desired; mark complete only after configured reading/checkpoint requirements.
- **Practical:** provide safe simulation with clear DEMO label; configurable scenarios and expected steps. CBS integration is not available in the project. Never send demo form data to production CBS.
- **Interactive blocks:** support MCQ, true/false, matching, drag-and-drop, and scenario branching. Each block defines type, prompt, options/content, answer key/scoring, attempts, feedback, required flag, and accessible keyboard alternative.
- **Next lesson:** enable once current required blocks are complete; show a clear locked reason otherwise. At module end, route to checkpoint/final assessment.

## 3. Question and assessment behavior

1. Present one item at a time or a configured sequence, with progress/remaining count.
2. Save an attempt and timestamp on submission; prevent duplicate submissions from creating duplicate points/completion.
3. On a correct response, show why it is correct and continue when the employee selects Continue.
4. On a wrong response, explain the misconception using approved content, indicate remaining attempts if limited, and offer review/AI help. Do not disclose answer keys before allowed.
5. Stop Lesson pauses progression at prerequisite knowledge checks. Define pass threshold and retry policy per course.
6. Final assessment may be timed/randomized only when course owner approves. Score and pass status are separate from course satisfaction rating.
7. On failure, record result and offer remediation; on pass, mark assessment complete and evaluate course completion rules.
8. Original prototype has only two-option tests. New formats and final assessment are **proposed**.

## 4. Progress calculation

Store progress at lesson, module, course, and employee level; show percent and state labels (not started, in progress, completed, overdue where assigned).

- Lesson % = completed required learning blocks / total required blocks × 100. Assessment pass is a separate criterion, unless the course owner marks an assessment as a required block.
- Module % = completed required lessons / total required lessons × 100. A module is complete only after all required lessons and module checkpoint pass.
- Course % = completed required modules / total required modules × 100. Course completion additionally requires passing the configured final assessment.
- Overall assigned learning % = weighted completed required course units / weighted total assigned required units × 100. Initial version should use equal weights unless HR explicitly configures weights; disclose weighting in reporting.
- Optional lessons are excluded from denominator by default and labeled optional. Failed attempts do not increase completion. Do not average quiz scores to calculate completion.
- Persist versioned progress server-side; retain prior course version and completion evidence if content changes materially.

The current prototype uses module count/array length, not a block-weighted persisted percentage; do not present its number as a validated employee record.

## 5. AI Mentor and lesson summary

See [AI Mentor Specification](AI_MENTOR_SPECIFICATION.md). Required controls: contextual question, grounded answer, citations/source references, explicit AI label, helpful/not helpful, clear/continue, summarize button inside each lesson, safe failure, and access-aware retrieval. No customer data should enter prompt context.

## 6. Ratings and HR insight

After course completion, prompt once for optional 1–5 stars and optional comment. Store course/version, rating, timestamp, employee association (access-restricted), and optional comment separately from grade/attempt tables. Allow edit for a defined window. HR report: response count, average/distribution, trend by course version, recurring themes, and response rate. Suppress small groups where identity could be inferred; avoid using ratings as employee performance scores. HR uses feedback to queue revisions, assigns owner, tracks decision and release.

## 7. Content and video production workflow

1. HR/L&D and department manager identify a learning gap and define audience/outcomes.
2. Content owner in the responsible department owns accuracy, policy sources, review date, and updates.
3. Subject matter expert prepares/verifies script, examples, and assessment key.
4. Presenter (SME or approved trainer) records; obtain consent and brand/privacy approvals.
5. Video editor produces accessible edit, captions, transcript, and approved graphics.
6. Content owner checks factual accuracy; relevant risk/compliance/legal/security reviewers approve sensitive material; HR/L&D approves pedagogy and course fit.
7. HR/Training Administrator uploads metadata and assets, configures version, audience, prerequisites, dates, and accessibility; authorized approver publishes.
8. Revisions create a new version; old attempts remain associated with the version completed. Set review date and archive/replace process.

Responsibilities are distinct: content owner (accountability), SME (subject accuracy), presenter (delivery), editor (production/accessibility), HR/Training Administrator (course configuration/publication). A named department must be assigned for every module before production.

## 8. Maps

- **Existing current React:** Branch Map embeds external OSM and provides city markers/address cards for seven cities; Employee Map expands the supplied divisions/departments and generic draft descriptions. These are frontend demo data, not feed integrations.
- **Proposed:** branch data API/admin CRUD with verified address, coordinates, branch type, contacts, hours, status, source, last-verified date; selection opens detail; city/branch search and keyboard controls. Employee chart reads approved org-unit source and only adds individual people after policy/HR approval. Department detail has HR-approved descriptions/contact route.

## 9. Corporate shop

- **Existing original artifact:** three SVG-illustrated offerings; a purchase handler subtracts local points if balance is enough and shows a local status. **Current React:** three vector-illustrated products with detail modal and local demo cart count. Neither uses inventory/orders.
- **Proposed:** product catalog fields include approved image, name, description, SKU, category, price/points, availability, size/variant, terms, and fulfillment. Detail view and order/checkout only when HR/Finance/Procurement confirms process. Demo should say request only and not change a real balance. Existing assets must be inventoried and approved before migration.

## 10. Administration and audit

HR can draft/preview/publish/archive courses and assign audiences; content owners edit their own approved domains; managers can view scoped team completion if authorized; system admin manages platform/identity/integration settings. Audit role, profile, assignment, content, assessment, rating moderation, AI admin setting, and shop changes with actor/time/old-new values as appropriate. No destructive content deletion; use archive/versioning.
