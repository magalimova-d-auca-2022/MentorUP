# UI/UX Requirements

## Existing identity and proposed direction

Keep the current DemirBank red accent, white/light-gray backgrounds, dark body text, dashboard cards, rounded surfaces, and compact sidebar. Preserve the current Russian UI as the base language unless management confirms multilingual launch. The implementation currently has mixed Russian/English labels in the new screens; normalize before review. Do not present sample content or demo actions as live bank systems.

## Navigation and layout

- Primary navigation: dashboard, learning plan, courses, calendar, questions, AI Mentor, maps, mentorship, shop, and profile. Keep labels plus consistent icons; do not rely on icon alone.
- Keep logo/home action, user identity, points only if approved, and profile access in header.
- On mobile, use a clear compact navigation pattern, ensure all destinations remain reachable, and avoid overlapping floating controls.
- Show breadcrumbs/back action in module pages and retain course context when navigating to AI.

## Visual system and action semantics

Use existing brand red for primary actions and active navigation, neutral surfaces for secondary content, green only for confirmed completion/success, amber for warnings, and red for errors. Buttons have visible hover, focus, disabled, loading, and pressed states. Each icon gets a label or accessible name: home, training, calendar, map pin, AI sparkle, rating star, cart/order, profile. Use consistent line weight and sizes. Never use decorative glyphs as the sole meaning for an action.

## Dashboard and profile

Course cards show title, audience/required status, due date, course progress %, state, and Continue/Start. Profile displays employee attributes the viewer is permitted to see, learning progress, completed courses, and last update. Distinguish illustrative sample from source-verified values in demo mode.

## Learning interface

- Course overview includes objectives, prerequisites, duration, owner/version, and module progress.
- Lesson layout: persistent lesson navigation; current lesson and format; accessible content area; clear progress; previous/next actions; separate lesson completion state.
- Video includes captions, transcript, playback speed, keyboard support, and completion criteria.
- Theory uses readable line length, heading hierarchy, steps, accessible images/diagrams, glossary definitions, and source links.
- Practical screens include a visible training environment label. Any CBS mock must say it is not connected and must use fictitious values.
- Stop Lesson/final tests show question progress, feedback, retry/remediation, and a clear pass state. Color is never the only pass/fail indicator.
- Show separate lesson/module/course/overall percentages and state labels; do not confuse quiz score with percent complete.

## AI controls

AI Mentor has an identifiable sparkle/chat icon with label “AI Mentor”. In each lesson provide **Summarize this Lesson with AI** as a secondary action. Explain that output is AI-generated, show sources/lesson version, give Helpful / Not helpful, and offer a safe route to HR/SME when unresolved. Do not present generated answer as bank policy without source grounding.

## Maps

- Branch Map and Employee Map are separate tab/switch controls, with active state and keyboard operation.
- Branch map shows an actual Kyrgyzstan map, markers at verified coordinates, clustering if needed, city/branch search/list, selected marker state, branch detail card (name, address, approved contact/hours, source/update date), attribution, loading/error/offline fallback. On mobile, list and map should both remain usable.
- Employee map shows DemirBank → four divisions → departments as an expandable tree with connectors, zoom/scroll, selected node detail, keyboard expansion, and accessible tree semantics. Add employee nodes only after permission and directory decision. No fabricated person cards.

## Shop

Preserve approved DemirBank product artwork and cards. Each card has recognizable product image/alt text, title, brief detail, price, availability, Details, and appropriate Order action. Detail view includes full approved information. Until integration, label the action “Request” or “Demo order”; show cart/request status and do not claim fulfillment.

## Accessibility and responsive behavior

Target WCAG 2.2 AA pending bank standard confirmation: keyboard-only operation, visible focus, logical headings, labels/errors, contrast, reduced motion, text scaling, screen reader status announcements, alt text, captions/transcripts, touch targets, and accessible drag/drop alternatives. Test desktop and mobile breakpoints. Ensure external map has an accessible list alternative.
