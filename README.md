# Case Tracker

A website where CDU nursing students log their hospital cases and see what they still need. Each student has their own list of cases, duty days, due dates and to-dos.

Built with Next.js, plain CSS and Supabase. Only the student side exists so far. Teachers will verify cases later.

## Start it

You need Node.js 24 and Docker Desktop.

1. Run `npm install`.
2. Run `npx supabase start`. The first time takes a while.
3. Create `.env.local` with the API URL and the publishable key from `npx supabase status`:

   ```
   SUPABASE_URL=
   SUPABASE_KEY=
   ```

4. Run `npm run dev` and open http://localhost:3000.

The login page has two practice students in development, so Google sign-in is optional. To use it, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env.local`, then run `npx supabase stop` and `npx supabase start`.

## Check it

| Command | What it does |
| --- | --- |
| `npm test` | Tests the logic in `lib` |
| `npm run test:db` | Tests the database and its access rules |
| `npm run build` | Checks the types and builds the site |

## Folders

| Folder | What is in it |
| --- | --- |
| `app` | The pages, and `actions.ts`, which saves changes |
| `components` | The parts of each screen, in a folder per screen. `shared` is for more than one screen |
| `lib` | The logic, its tests, and `cases.ts`, which reads the database |
| `supabase` | The database: migrations, access rules, tests and practice data |

## Privacy

Never put real patient or student data in this repository. Patients are initials only, and all practice data is invented. Keep keys in `.env.local`, which Git ignores.
