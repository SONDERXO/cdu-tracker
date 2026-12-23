/* The day a student has to hand something in, one per requirement. Only the student sees it. */
create table public.due_dates (
  student_id uuid default auth.uid() references public.profiles on delete cascade,
  requirement_id text references public.requirements,
  day date not null,
  primary key (student_id, requirement_id)
);
alter table public.due_dates enable row level security;
grant select, delete, insert (requirement_id, day), update (requirement_id, day) on public.due_dates to authenticated;
create policy "students read their own" on public.due_dates for select to authenticated using (student_id = (select auth.uid()));
create policy "students add their own" on public.due_dates for insert to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_student()));
create policy "students change their own" on public.due_dates for update to authenticated using (student_id = (select auth.uid()));
create policy "students delete their own" on public.due_dates for delete to authenticated using (student_id = (select auth.uid()));
