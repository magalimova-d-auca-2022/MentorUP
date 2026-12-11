# Current Website Analysis — MentorUP / DemirBank

## Scope and evidence

Reviewed the bundled source artifact `prototype-original.html`, current React source under `src/`, `index.html`, `package.json`, `server.js`, and `README.md`. The original artifact is a JavaScript-unpacked single HTML export; current source is a React/Vite prototype. There is no backend, API schema, database, authentication service, or deployment configuration in this project. No runtime, build, integration, or security tests were run for this documentation task.

This distinction matters: the supplied HTML and current React project are not equivalent. The React project has replaced several of the original demo interactions. See [the technical specification](TECHNICAL_SPECIFICATION.md) for target-state recommendations.

## Existing architecture

- **Original artifact:** `prototype-original.html` is a self-contained bundle. It contains a manifest of compressed assets, an unpacking script, a template, and an embedded `DCLogic` component. It requires JavaScript and is opened directly as a file. Its embedded model stores the application state in memory.
- **Current working source:** React 19, React DOM, and Vite are declared in `package.json`. `src/main.jsx` renders the page shell and original prototype-era sections; `src/enhancements.jsx` supplies the current map, training, and shop components. Styling is in `src/style.css` and `src/enhancements.css`.
- **Backend:** none found. `server.js` serves local files only; it does not implement a business API. `npm run dev` is the local Vite development command. No identity provider, database, external CBS integration, or AI service is configured.
- **Persistence:** React state and original embedded state are in-memory only. Refreshing resets demo changes. There is no durable user or progress record.

## Navigation and visual design

The original navigation contains Главная, ИИ-помощник, Доска вопросов, План обучения, Календарь, Тренинги и тесты, Карта, Наставничество, plus DemirStore and Личный кабинет actions. The current React shell retains the sidebar and header structure. It uses a white and light-gray surface, dark text, rounded cards, and a DemirBank red accent (the original uses approximately `#a8321f`; current CSS uses `#9f2e22`). Responsive CSS reflows the sidebar on narrow screens.

The presentation is a dashboard with a welcome banner, plan progress, next training, bonus points, and shortcuts. The greeting and employee identity are static demo values. Several labels in the newly added map/training components remain mixed-language; this is a content-quality issue for a leadership presentation.

## Section-by-section findings

| Section | What exists and how it behaves | Functional in the prototype | Visual/demo only or missing |
|---|---|---|---|
| Dashboard | Banner, training plan count, next session, bonus count, shortcut cards. | Navigation buttons switch local views; progress and bonus values derive from local state. | No personalized data, server scheduling, notices, role-based dashboard, or persistence. |
| Authentication | No login form or session handling. | Nothing. | Individual accounts, SSO/MFA, roles, session expiry, and access control are absent. |
| Employee profile | A personal-account view with sample name, role, department, mentor, completion count, and points. | Displays local demo values. | No profile record, role assignment, editing, employment data source, or permissions. |
| Plan/calendar | Four December 2026 topics and dates; selectable calendar days and sample event details. | Local day selection and links to training. | Fixed dates, no calendar feed, assignment rules, reminders, or admin editing. |
| Training catalog | Four modules; new React view gates later modules based on preceding completion. | Module navigation; video/theory/CBS demo sections; in-memory format progress; two-option stop test and completion state. | Video is a playable UI preview, not an actual lesson file. Learning content is short sample text. CBS is expressly not connected. No server grading, course versions, final assessment, progress persistence, or lesson content management. |
| Original stop lessons/tests | Original bundle defines four modules, each with three lessons. A lesson view marks the lesson seen; the checkpoint becomes available after all three are seen. The module question has two choices; a correct choice marks the module done and awards 20 local points. | These rules exist in the original bundled script. | There is no question bank, varied assessment format, backend attempt record, durable score, or manager reporting. The current React detail flow is a replacement, not a faithful continuation of the original three-lesson structure. |
| AI assistant | Input, suggestion buttons, and a demo-response card. | Input can reveal the same static demo answer. | No model/API call, lesson context, terminology retrieval, citations, guardrails, answer evaluation, or chat persistence. |
| Discussion board | Two sample questions; text input adds a local question. | Add-to-list interaction in current React state. | No replies, moderation, identity, server storage, or notifications; opening a question shows a demo notice. |
| Branch map | Current React embeds OpenStreetMap and overlays seven selectable city markers; selecting a city shows a local list and address panel. | City/branch selection, external official-site link, and telephone link. | Map tiles need internet; markers are UI overlays and are not tied to a branch geocoding feed. No branch API, routing, hours validation, admin branch maintenance, or map-key/service fallback. Address examples require confirmation against the current bank directory. |
| Employee map | Current React has a separate organization-tree view with the four requested divisions; selecting a division expands departments; selecting a department opens a generic description. Zoom controls and horizontal scrolling are present. | Expand/collapse and detail selection are local UI actions. | No real employee/manager identities, authorization, HR directory, employee search, or staff cards. Descriptions are draft summaries to be validated. |
| Original map behavior | Original bundle has a city view with positioned buttons on an abstract gray canvas, branch-address lists, and a separate departments view. It includes sample employee names and roles in department/mentee data. | City selection changes local branch list; department switches and expandable detail are present; message UI returns a demo status. | Not a real geographical map. Sample names/positions are not authoritative and must not be treated as employee data. It does not match the newer two-view map model. |
| Shop | Current React presents three illustrated merchandise cards, detail modal, and local demo-order count. | Detail modal and add-to-demo-order interactions. | No checkout, stock, order record, points deduction, fulfillment, or transaction API. The original bundle instead has three vector-art products and locally deducts points if the balance is sufficient. Neither version connects to inventory or HR benefits. |
| Mentor view | Current React presents three sample mentee names and fixed progress/topics. | Local tab selection. | The names and percentages are hard-coded; no employee data, manager relationship, access checks, or progress source. The original also includes fabricated sample names and scores. |
| CBS | Current React provides a form-like practice screen and completion message. | Local simulation state. | No CBS connectivity. UI states that it is not connected; do not represent it as a real transaction. |

## Data and state observed

Original embedded state includes selected tab/city/day, points, completed-module map, seen lesson keys, discussion questions, AI asked flag, shop message, mentee index, and sample branch/department/mentee lists. Current React state includes selected route, completed indexes, question drafts, AI prompt/asked flag, selected date/mentee/course, lesson formats, cart, and toast. Both are client-side demo state.

## Design and asset notes

The visual identity is carried by DemirBank red, white/gray panels, simple line icons, a compact left navigation, and rounded cards. The original shop product artwork is inline SVG path data (mug, shirt, and bonus-day symbol), not a connected product-image library. The current React shop uses inline SVG illustrations. No external image inventory or content upload facility exists in the project.

## Verified external facts and limits

The official DemirBank retail page presents a branch/location finder; its data should be the source of truth for branch name, address, and hours: [DemirBank retail / branch finder](https://www.demirbank.kg/ru/retail). The current React map uses [OpenStreetMap](https://www.openstreetmap.org/) tiles, so tile availability, attribution, privacy, and license terms need to be reviewed before production use.
