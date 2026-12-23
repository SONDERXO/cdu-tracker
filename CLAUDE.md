# Case Tracker

A website where CDU nursing students log hospital cases and teachers verify them. Next.js (App Router) with plain CSS. Supabase holds the database; the site does not use it yet. Vercel comes in a later build step.

- Read `DESIGN.md` before you change anything people see.
- `npm run dev` starts the site. `npm test` checks the logic. `npm run build` must pass before a step is done.
- The database needs Docker Desktop. `npx supabase db start` starts it, `npx supabase db reset` rebuilds it from `supabase/migrations`, `npm run test:db` checks its rules.
- Never change a migration that is on `main`. Add a new one.
- A new table needs row level security, its policies and its own grants. Nothing is open by default.
- All dates and times are Philippine time. Use `lib/time.ts`.
- `lib/today.ts` holds invented examples until the database exists. `EXAMPLE=empty`, `slow` or `error` shows those states.
- A server action returns what went wrong in plain words, or null. Once accounts exist, each one must check the signed-in student.
- Patients are initials only. Never put real patient or student data, or the College's PDF files, in this repository.
