# Phase 1 — MentorUp audit and workspace foundation

## Scope

The current application is the React/Vite prototype in `src/`. The sidebar uses
local page state rather than URL routes. `prototype-original.html` is a separate
bundled prototype and is not the entry point for the current application.
`index.html` loads `src/main.jsx`. The Node `server.js` serves static files and
does not provide an identity, database, or business API.

This phase adds a demo role selector at the sidebar account area. On small
screens the selector is in the header because the sidebar becomes a bottom
navigation bar. The five workspaces share the existing screens and design.
The selector also opens the personal profile. No production identity or
administrative workflow is connected.

## Existing functionality reviewed

| Area | Current implementation and limits |
| --- | --- |
| Shell and dashboard | `src/main.jsx` owns navigation, header, welcome banner, progress and bonus cards. `src/style.css` provides the responsive shell and corporate palette. |
| Profiles and employee map | `src/data/employeeDirectory.js` contains synthetic profiles and mentor relationships. `src/enhancements.jsx` renders the branch map, employee directory and organization view. There is no HR feed. |
| Plan and calendar | The plan and December 2026 calendar use local sample data in `src/main.jsx`. No scheduling service is connected. |
| Training and tests | `src/data/learningModules.js` supplies the catalog. `CourseDetail` in `src/enhancements.jsx` controls sequential unlocking. `DepositExpertTraining` and `src/data/depositTraining.js` provide the first module, exercises and final assessment. Other modules retain their existing demo flows. |
| CBS | The training flow contains a local CBS simulation. No bank transactions or CBS connection are available. |
| Questions and AI | The Question Board uses React state. The AI page provides a static demo response. The floating DemirMind assistant uses the demo adapter in `src/services/demirMind.js`. Neither connects to an AI service. |
| Mentorship and diary | The mentor/mentee views use `mentorId` relationships. `src/data/personalDiary.js` scopes shared entries to current assignments and notes to their owner in browser storage. This is simulated access. |
| DemirStore | `StorePlus` in `src/enhancements.jsx` displays sample products and a local demo cart. No inventory, fulfillment, or purchase service is connected. |
| Localization | `src/i18n.jsx` uses the existing `src/locales/en.json` and `ru.json` catalogs. The selected language is stored locally. New role labels and descriptions use the same catalogs. User-entered text remains in its original language. |
| State and storage | Language, demo account, diary and drafts use local storage. Learning progress is now stored per demo account under `mentorup-learning-state-v1`. Existing unsaved in-memory progress from an older running build cannot be recovered after a refresh. The board, chat and cart remain local session state. |
| Fabrica | No connector or API contract exists in the project. An integration can be designed when the approved interface, identity mapping and data ownership are available. |

## Workspace access

`src/data/workspaces.js` defines workspace labels, demo identities, page
allowlists and shortcuts. Existing mentor and mentee identities retain access
to Mentorship and Personal Diary. The three additional demo identities have
access to the common employee screens and a role overview with relevant
shortcuts. Unknown roles and pages are denied by the navigation check.
The employee map excludes the synthetic workspace identities.

| Workspace | Additional scope in this phase |
| --- | --- |
| Mentee | Own mentor and shared diary |
| Mentor | Assigned mentees and shared diary |
| Quality Control Department | Common learning, directory and calendar screens, with quality shortcuts |
| Branch Director | Common screens, with branch and calendar shortcuts |
| Personnel Development Department | Common screens, with learning and calendar shortcuts |

These are demonstration navigation rules. The system role, job position,
mentorship status and workspace role remain separate. Selecting a workspace
changes the demo identity, not a bank account's privileges. No privileged
editing, employee evaluation, or approval workflow has been added.

## Remaining work and limitations

- Connect authenticated identity, role assignments, employee data and
  server-side authorization before using real records. Browser storage and
  the demo selector are accessible to anyone using that browser profile.
- Confirm the access matrix and business workflows for ОКК, branch directors
  and ОРП with the relevant owners. Their management tools and reports belong
  in later phases.
- Define a governed Fabrica integration contract, storage, audit logging,
  retention and migration before connecting bank data.
- Replace demo course, branch, AI, shop and CBS integrations with approved
  services as their phases are scheduled. Verify translated training content
  with its owners before production use.
- Reconcile the sample plan and calendar labels with the catalog before
  importing assignments. Their current source arrays differ for the last module.
- The original localization mechanism translates known phrases. New dynamic
  content requires explicit translations and review.
