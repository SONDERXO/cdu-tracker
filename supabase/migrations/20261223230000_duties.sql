/* The days a student has duty, one area per day. Only the student sees them. */
create table public.duties (
  student_id uuid default auth.uid() references public.profiles on delete cascade,
  day date,
  area text not null check (area in ('OR', 'DR', 'MS', 'CHN', 'PSY', 'RES')), -- the names are in lib/duty.ts
  primary key (student_id, day)
);
alter table public.duties enable row level security;
grant select, delete, insert (day, area), update (day, area) on public.duties to authenticated;
create policy "students read their own" on public.duties for select to authenticated using (student_id = (select auth.uid()));
create policy "students add their own" on public.duties for insert to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_student()));
create policy "students change their own" on public.duties for update to authenticated using (student_id = (select auth.uid()));
create policy "students delete their own" on public.duties for delete to authenticated using (student_id = (select auth.uid()));
