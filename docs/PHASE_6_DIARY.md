# Phase 6 — Development Journal and Personal Diary

- Mentors write entries for assigned mentees only and see their own mentoring entries.
- Mentees see only their own learning entries. Journals are separated by author and active role.
- Personal notes and drafts remain scoped to the owner in the interface. No Quality Control journal summary is available.
- Interface labels and demonstration content are localized. Employee-authored text is preserved when switching languages.

## Deployment limitation

This prototype stores records and drafts in browser local storage. Client-side checks restrict application views, but cannot protect data from someone with access to browser storage or developer tools. Before using real employee notes, move storage to an authenticated backend and enforce ownership, active roles and mentorship assignments on the server. Keep private notes and drafts out of AI and other users' endpoints.
