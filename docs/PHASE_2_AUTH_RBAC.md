# Phase 2 — Authentication and role workspaces

## Prototype sign-in

Open the app to reach the bilingual login. Five clearly labeled demo accounts can be selected directly, or entered using the usernames shown under **Demo sign-in details** and the shared demo password. These are synthetic identities and are never corporate credentials. Sign out to select another identity.

The mentor account also has the MENTEE role. Its account menu switches only between assigned roles. Learning progress and rewards remain tied to the same employee ID. On first demo sign-in, an existing sample profile’s completed modules initialize local progress if no saved state exists. This account has no assigned mentor in its MENTEE workspace, so that view displays an empty assignment state.

The demo session is stored in sessionStorage and restored on refresh in the same browser tab. Logout clears it. Progress, review drafts, and branch review notes use localStorage and remain in the browser after logout. Do not enter confidential information.

Set `VITE_MENTORUP_DEMO_MODE=false` before building to disable demo sign-in and session restoration. Corporate sign-in is unavailable until an approved identity provider is integrated.

## Access

The central configuration is in `src/data/workspaces.js`. Each role has a navigation order, page allowlist, and action permissions. The route resolver checks the active session and module prerequisites. Unauthorized routes return to the workspace home; unauthenticated routes return to login.

- MENTEE sees personal learning and the assigned mentor.
- MENTOR sees assigned mentees and their learning progress.
- QUALITY_CONTROL reviews training summaries and records demo review marks.
- BRANCH_DIRECTOR sees employees in the assigned branch and can save a local branch review note.
- HR_CONTENT_MANAGER manages local content drafts and can view the employee directory.

Content drafts and review marks do not publish or change live training materials. Employee directory data and role assignments are synthetic. The employee map is scoped to the active role; branch locations remain public reference information.

## Production integration

This is a frontend-only demonstration. Client code, localStorage, sessionStorage and demo credentials are not security boundaries. Do not deploy this authentication mechanism with real bank data.

Replace the demo adapter in `src/data/auth.js` with the bank-approved identity provider and server-managed sessions. Obtain employee identity, assigned roles, branch scope and mentorship relationships from trusted server records. Enforce authorization on every API request, including record ownership, assignment changes and role activation. Use secure, HttpOnly cookies with appropriate SameSite and CSRF protection, session expiry and revocation, audit logs, and protected storage for private notes. Never send unauthorized records to the browser. Replace local progress, rewards and review storage with authorized server APIs. Publishing content and real corporate authentication remain integration work.
