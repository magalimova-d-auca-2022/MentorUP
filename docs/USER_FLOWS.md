# User Flows

These are target-state flows. The existing demo has no authentication, backend persistence, real AI, or production CBS. Current prototype behavior is described in [Current Website Analysis](CURRENT_WEBSITE_ANALYSIS.md).

## Employee onboarding and learning

1. Employee signs in with bank-approved SSO/MFA.
2. Platform resolves active employee record, position, department, division, branch, and platform role from approved sources. Missing/conflicting attributes produce a help message, not guessed access.
3. Dashboard shows required courses, due dates, completion %, next action, and a resume link. Employee can inspect own profile and allowed bank/branch/org info.
4. Employee opens a course card and sees purpose, objectives, duration, prerequisites, progress, content owner, and version.
5. Employee enters the first lesson. Lesson navigation indicates complete/current/locked states and format checklist.
6. Employee watches an approved video or uses its transcript, reads theory/diagrams, and completes practical simulation. During a real lesson, they may ask AI a contextual question or select **Summarize this Lesson with AI**.
7. Formative questions provide feedback. A wrong answer records an attempt, explains the concept, offers review/AI help, and preserves progress without falsely completing the checkpoint.
8. Once required lesson blocks are done, employee proceeds to a Stop Lesson checkpoint. Passing unlocks the next lesson/module; failure routes to remediation and permitted retry.
9. Employee completes final assessment. Server records score, attempt, course version, and pass status separately from learning progress and rating.
10. Course completion updates lesson/module/course/overall percentages and dashboard across sessions. Employee can provide 1–5 stars and optional feedback.

## Wrong answer and AI support

Employee receives a concise explanation tied to the approved lesson, can ask follow-up, open recommended section, or retry. AI answers show source and uncertainty. Assessment answer keys remain hidden if policy requires. AI use never changes score or marks a lesson complete.

## Department Manager

1. Sign in; system applies verified direct-report/org scope.
2. View team completion/due status, without unrelated employee data.
3. Recommend training or request a course; cannot alter employee result.
4. Review owned department content, add SME corrections, submit for approval.
5. Receive report on overdue/incomplete assignments according to policy.

## HR / Training Administrator

1. Sign in with privileged account and MFA.
2. Create course draft/version, define audience, objectives, modules, lesson blocks, activity types, prerequisite/checkpoint/final assessment, pass rules, duration, and review date.
3. Assign content owner and SME; add video/text/diagram/practical assets.
4. Preview as learner and verify keyboard/mobile behavior.
5. Route to content owner and risk/compliance/legal/security review where appropriate; publish after approvals.
6. Assign to role/position/branch audience; monitor aggregate completion and exceptions.
7. Review course ratings separate from test scores, inspect safe aggregate/comment themes, create revision request, and publish new version.

## Content owner and video team

1. Identify learning need and define measurable objectives.
2. SME prepares and verifies script, examples, procedures, and assessment keys.
3. Presenter records; editor produces final cut, transcript, captions, and accessible graphics.
4. Owner validates factual accuracy; relevant control function reviews sensitive material; HR/L&D reviews learning design.
5. HR admin uploads, versions, schedules, and publishes with approvals, audience, and review date.
6. Material updates create new version; prior completions remain linked to earlier version and policy determines retraining.

## HR/IT administrator roles

System administrator provisions integrations, SSO, RBAC, retention, logging, and availability; validates service health without default access to course feedback or assessment content. HR manages learning content and assignment operations. Separation of duties is configurable and audited.

## Shop request (future)

Employee opens an approved item, inspects image/detail/price/availability, then submits an order request. The platform confirms request ID/status, not a completed purchase, until procurement/fulfillment and points settlement are integrated. Existing prototype only changes local state.
