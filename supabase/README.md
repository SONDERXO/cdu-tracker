# Database

- `migrations`: the tables, access rules and requirements, in order. Never change one that is on `main`. Add a new one.
- `seed.sql`: two practice students with invented data, for this computer only.
- `tests`: checks of the access rules. Run them with `npm run test:db`.
- `config.jsonc`: the settings of the local Supabase.

`npx supabase db reset` deletes the local data and builds the database again from these files.

A new table needs row level security, its policies and its own grants. Nothing is open by default.
