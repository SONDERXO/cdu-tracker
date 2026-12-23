/* A student's own to-dos. Only the student sees them. */
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references public.profiles on delete cascade,
  text text not null check (trim(text) <> '' and length(text) <= 200),
  day date, -- the due date, if there is one
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.todos (student_id);
alter table public.todos enable row level security;
grant select, delete, insert (text, day), update (done_at) on public.todos to authenticated;
create policy "students read their own" on public.todos for select to authenticated using (student_id = (select auth.uid()));
create policy "students add their own" on public.todos for insert to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_student()));
create policy "students change their own" on public.todos for update to authenticated using (student_id = (select auth.uid()));
create policy "students delete their own" on public.todos for delete to authenticated using (student_id = (select auth.uid()));
