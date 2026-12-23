# Case Tracker

A website where CDU nursing students log hospital cases and teachers verify them. Next.js (App Router) with plain CSS. Supabase holds the database and the accounts. Vercel comes in a later build step.

Only the student side is built. Teacher and admin screens are paused, so a logged case counts at once (`countDone` in `lib/progress.ts`). When teachers join, count only `verified` there. Email reminders are approved but not built.

It is each student's own to-do list and case tracker, a nicer version of the College's spreadsheet. There are no groups, and students have no year or section for now (the database still has sections, for teachers later): every student marks everything for themselves, also work done with a group or a class.

- Read `DESIGN.md` before you change anything people see.
- Start the site: `npx supabase start`, then `npm run dev`. The first time, put `SUPABASE_URL` and `SUPABASE_KEY` (the API URL and the publishable key from `npx supabase status`) in `.env.local`.
- Google sign-in on this computer needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`, then `npx supabase stop` and `npx supabase start`. Never put them in the repository. Only addresses of 8 digits at `@cdu.edu.ph` become students.
- The login page has two practice students in development, from `supabase/seed.sql`. All their data is invented. Nina gets the tour, Mika has seen it.
- `npm test` checks the logic. `npm run build` must pass before a step is done.
- The database needs Docker Desktop. `npx supabase db reset` rebuilds it from `supabase/migrations`, `npm run test:db` checks its rules.
- Never change a migration that is on `main`. Add a new one.
- A new table needs row level security, its policies and its own grants. Nothing is open by default.
- All dates and times are Philippine time. Use `lib/time.ts`.
- `lib/cases.ts` reads the database, `app/actions.ts` changes it. The access rules in the database decide what a student sees and may change.
- On the hosted project, turn on only Google sign-in. Email sign-up must be off there.
- A server action returns what went wrong in plain words, or null. Each one must act as the signed-in student, through `connect()`.
- A student's first visit opens the tour (`/start`, `components/tour.tsx`): the real screens with practice saves. A screen in the tour must save through `useActions` (`components/actions.ts`) and never import `app/actions.ts`, or practice would reach the database. The color step after the practice (`LookPicker`) does save. `profiles.toured` says who has seen it.
- The Excel import (`/settings/excel`) reads the class tracker in the browser. Never send the file or a name in it to the server: only counts go to `importCases`. Its cases are marked `carried` and may miss their date and details.
- Patients are initials only. Never put real patient or student data, or the College's PDF and Excel files, in this repository.
