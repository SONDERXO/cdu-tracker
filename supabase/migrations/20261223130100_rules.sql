-- Who is asking. These read past the access rules on purpose, so they only ever answer about the caller.
create function private.is_admin() returns boolean language sql stable security definer set search_path = ''
  return exists (select 1 from public.profiles where id = auth.uid() and is_admin and approved);

create function private.is_student() returns boolean language sql stable security definer set search_path = ''
  return exists (select 1 from public.profiles where id = auth.uid() and role = 'student');

create function private.my_section() returns uuid language sql stable security definer set search_path = ''
  return (select section_id from public.profiles where id = auth.uid());

create function private.my_groups() returns uuid[] language sql stable security definer set search_path = ''
  return array(select group_id from public.group_members where student_id = auth.uid());

/* The sections an approved teacher has. Empty for everyone else. */
create function private.taught_sections() returns uuid[] language sql stable security definer set search_path = ''
  return array(
    select t.section_id from public.section_teachers t join public.profiles p on p.id = t.teacher_id
    where p.id = auth.uid() and p.role = 'teacher' and p.approved);

grant execute on all functions in schema private to authenticated;

-- Lists everyone who is signed in may read.
alter table public.batches enable row level security;
alter table public.sections enable row level security;
alter table public.courses enable row level security;
alter table public.field_definitions enable row level security;
alter table public.requirements enable row level security;
alter table public.batch_requirements enable row level security;
grant select on public.batches, public.sections, public.courses, public.field_definitions, public.requirements, public.batch_requirements to authenticated;
create policy "signed in reads" on public.batches for select to authenticated using (true);
create policy "signed in reads" on public.sections for select to authenticated using (true);
create policy "signed in reads" on public.courses for select to authenticated using (true);
create policy "signed in reads" on public.field_definitions for select to authenticated using (true);
create policy "signed in reads" on public.requirements for select to authenticated using (true);
create policy "signed in reads" on public.batch_requirements for select to authenticated using (true);

-- Admin setup.
grant insert, update, delete on public.batches, public.sections, public.batch_requirements to authenticated;
create policy "admin adds" on public.batches for insert to authenticated with check ((select private.is_admin()));
create policy "admin changes" on public.batches for update to authenticated using ((select private.is_admin()));
create policy "admin deletes" on public.batches for delete to authenticated using ((select private.is_admin()));
create policy "admin adds" on public.sections for insert to authenticated with check ((select private.is_admin()));
create policy "admin changes" on public.sections for update to authenticated using ((select private.is_admin()));
create policy "admin deletes" on public.sections for delete to authenticated using ((select private.is_admin()));
create policy "admin adds" on public.batch_requirements for insert to authenticated with check ((select private.is_admin()));
create policy "admin changes" on public.batch_requirements for update to authenticated using ((select private.is_admin()));
create policy "admin deletes" on public.batch_requirements for delete to authenticated using ((select private.is_admin()));

alter table public.section_teachers enable row level security;
grant select, insert, delete on public.section_teachers to authenticated;
create policy "admin or the teacher reads" on public.section_teachers for select to authenticated
  using (teacher_id = (select auth.uid()) or (select private.is_admin()));
create policy "admin adds" on public.section_teachers for insert to authenticated with check ((select private.is_admin()));
create policy "admin deletes" on public.section_teachers for delete to authenticated using ((select private.is_admin()));

-- People. Role and is_admin are not granted, so nobody can change them through the site.
alter table public.profiles enable row level security;
grant select, update (name, approved, section_id) on public.profiles to authenticated;
create policy "self, their teachers and admins read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "admin changes" on public.profiles for update to authenticated using ((select private.is_admin()));

-- Groups are set up by the teacher of the section, or an admin.
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
grant select, insert, update (name), delete on public.groups to authenticated;
grant select, insert (group_id, student_id), delete on public.group_members to authenticated;
create policy "members, teachers and admins read" on public.groups for select to authenticated
  using (id = any ((select private.my_groups())::uuid[]) or section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "teachers and admins add" on public.groups for insert to authenticated
  with check (section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "teachers and admins rename" on public.groups for update to authenticated
  using (section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "teachers and admins delete" on public.groups for delete to authenticated
  using (section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "members, teachers and admins read" on public.group_members for select to authenticated
  using (group_id = any ((select private.my_groups())::uuid[]) or section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "teachers and admins add" on public.group_members for insert to authenticated
  with check (section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));
create policy "teachers and admins delete" on public.group_members for delete to authenticated
  using (section_id = any ((select private.taught_sections())::uuid[]) or (select private.is_admin()));

create function private.fill_group_member() returns trigger language plpgsql set search_path = '' as $$
begin
  select section_id, course_code into new.section_id, new.course_code from public.groups where id = new.group_id;
  if not exists (select 1 from public.profiles where id = new.student_id and section_id = new.section_id) then
    raise exception 'This student is not in the section of the group.';
  end if;
  return new;
end $$;
create trigger fill before insert on public.group_members for each row execute function private.fill_group_member();

-- Credit. Written only by the triggers further down.
alter table public.entry_credits enable row level security;
grant select on public.entry_credits to authenticated;
create policy "the student and their teachers read" on public.entry_credits for select to authenticated
  using (student_id = (select auth.uid())
    or exists (select 1 from public.profiles p where p.id = student_id and p.section_id = any ((select private.taught_sections())::uuid[])));

-- Entries.
alter table public.entries enable row level security;
grant select, delete, insert (requirement_id, status, occurred_at, signed_at, fields), update (status, occurred_at, signed_at, fields)
  on public.entries to authenticated;
create policy "the student and the people they share it with read" on public.entries for select to authenticated
  using (student_id = (select auth.uid())
    or group_id = any ((select private.my_groups())::uuid[])
    or (group_id is null and section_id = (select private.my_section()))
    or exists (select 1 from public.entry_credits c where c.entry_id = id and c.student_id = (select auth.uid())));
-- Teachers do not see drafts. Group and class work belongs to the section it was made in, a case to the section its student is in now.
create policy "teachers read what was sent" on public.entries for select to authenticated
  using (status <> 'draft' and (section_id = any ((select private.taught_sections())::uuid[])
    or (section_id is null and exists (
      select 1 from public.profiles p where p.id = student_id and p.section_id = any ((select private.taught_sections())::uuid[])))));
create policy "students add their own" on public.entries for insert to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_student()));
create policy "students change their own" on public.entries for update to authenticated using (student_id = (select auth.uid()));
create policy "students delete their own drafts" on public.entries for delete to authenticated
  using (student_id = (select auth.uid()) and status = 'draft');

/* Checks what an entry holds. The site shows these messages, so they are written for students. They never repeat what was typed. */
create function private.check_entry(e public.entries, r public.requirements) returns void language plpgsql stable set search_path = '' as $$
declare
  bad text;
  missing text;
begin
  select k into bad from jsonb_object_keys(e.fields) k where k <> all (r.guidebook_fields) limit 1;
  if bad is not null then raise exception 'This requirement has no field called %.', bad; end if;

  if exists (select 1 from jsonb_each(e.fields) f where jsonb_typeof(f.value) in ('object', 'array')) then
    raise exception 'A field holds one value.';
  end if;
  if exists (select 1 from jsonb_each_text(e.fields) f where f.key like '%Initials' and f.value !~ '^([[:alpha:]][. -]*){0,5}$') then
    raise exception 'Use initials only, such as M.S.';
  end if;
  if coalesce(e.fields ->> 'babySexAndLastNameInitial', '') !~* '^ *(baby)? *(boy|girl)? *([[:alpha:]][.]?)? *$' then
    raise exception 'Write only the baby''s sex and last initial, such as Baby Boy A.';
  end if;
  select d.label into bad from jsonb_each_text(e.fields) f join public.field_definitions d on d.key = f.key
    where d.type = 'select' and f.value <> '' and not d.options ? f.value limit 1;
  if bad is not null then raise exception 'Pick one of the choices for %.', bad; end if;

  -- A few minutes of room, because the clock of a phone can run ahead.
  if greatest(e.occurred_at, e.signed_at) > now() + interval '5 minutes' then
    raise exception 'That date is in the future. Pick the day it happened.';
  end if;

  if e.status = 'draft' then return; end if;
  select string_agg(d.label, ', ' order by d.position) into missing from public.field_definitions d
    where (d.key = r.date_field and e.occurred_at is null)
      or (d.key = any (r.guidebook_fields) and (d.required or (r.unit = 'caseLoad' and d.type = 'date')) and coalesce(e.fields ->> d.key, '') = '');
  if missing is not null then raise exception 'Fill in: %.', missing; end if;
end $$;

create function private.before_entry() returns trigger language plpgsql set search_path = '' as $$
declare
  r public.requirements;
begin
  select * into r from public.requirements where id = new.requirement_id;
  if not found then raise exception 'This requirement does not exist.'; end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'submitted') then raise exception 'A new entry is a draft or is sent to your teacher.'; end if;
    if r.scope <> 'individual' then
      select section_id into new.section_id from public.profiles where id = new.student_id;
      if new.section_id is null then raise exception 'You are not in a section yet.'; end if;
    end if;
    if r.scope = 'group' then
      select group_id into new.group_id from public.group_members
        where student_id = new.student_id and section_id = new.section_id and course_code = r.course_code;
      if new.group_id is null then raise exception 'You are not in a group for this course yet. Ask your teacher to add you.'; end if;
    end if;
    -- shortcut: two people saving at the same second can still make two. That is harmless, because progress stops at the required count.
    if r.unit in ('document', 'checklist') and exists (
      select 1 from public.entries e where e.requirement_id = r.id and case r.scope
        when 'individual' then e.student_id = new.student_id
        when 'group' then e.group_id = new.group_id
        else e.section_id = new.section_id end)
    then raise exception 'There is already an entry for this. Open that one instead.'; end if;
  elsif current_user = 'authenticated' then
    -- A change made by the student. A review runs as the owner of review_entry and skips this part.
    if old.status = 'verified' then
      new.status := 'submitted';
    elsif new.status <> old.status then
      if new.status = 'draft' then raise exception 'An entry that was sent cannot become a draft again.'; end if;
      if new.status <> 'submitted' then raise exception 'Only a teacher can verify or return an entry.'; end if;
    end if;
  end if;

  if tg_op = 'UPDATE' then new.version := old.version + 1; end if;
  perform private.check_entry(new, r);
  return new;
end $$;
create trigger before_save before insert or update on public.entries for each row execute function private.before_entry();
grant execute on function private.check_entry(public.entries, public.requirements) to authenticated;

/* Gives credit when an entry is verified, and holds it back while the entry is checked again. */
create function private.after_entry() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'verified' and old.status <> 'verified' then
    insert into public.entry_credits (entry_id, student_id, requirement_id, case_load_type)
      select new.id, s.id, new.requirement_id, new.fields ->> 'caseLoadType' from (
        select new.student_id as id where new.section_id is null
        union select student_id from public.group_members where group_id = new.group_id
        union select id from public.profiles where new.group_id is null and section_id = new.section_id
        union select student_id from public.entry_credits where entry_id = new.id
      ) s
      on conflict (entry_id, student_id) do update set active = true, case_load_type = excluded.case_load_type;
  elsif old.status = 'verified' and new.status <> 'verified' then
    update public.entry_credits set active = false where entry_id = new.id;
  end if;
  return null;
end $$;
create trigger after_save after update on public.entries for each row execute function private.after_entry();

/* Someone who joins a group or a section later gets the credit for work that is already verified. */
create function private.credit_newcomer() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'group_members' then
    insert into public.entry_credits (entry_id, student_id, requirement_id)
      select id, new.student_id, requirement_id from public.entries where group_id = new.group_id and status = 'verified'
      on conflict do nothing;
  else
    insert into public.entry_credits (entry_id, student_id, requirement_id)
      select id, new.id, requirement_id from public.entries where group_id is null and section_id = new.section_id and status = 'verified'
      on conflict do nothing;
  end if;
  return null;
end $$;
create trigger credit_newcomer after insert on public.group_members for each row execute function private.credit_newcomer();
create trigger credit_newcomer after insert or update of section_id on public.profiles for each row execute function private.credit_newcomer();

/* Taking someone out of a group is a correction, so the credit goes too. */
create function private.uncredit_member() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.entry_credits c using public.entries e where e.id = c.entry_id and e.group_id = old.group_id and c.student_id = old.student_id;
  return null;
end $$;
create trigger uncredit_member after delete on public.group_members for each row execute function private.uncredit_member();

/* The only way to verify or return an entry. `seen_version` is the version the teacher had on screen. */
create function public.review_entry(entry uuid, seen_version int, decision text, remark text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  e public.entries;
begin
  select * into e from public.entries where id = entry for update;
  if not found or e.status = 'draft' or not coalesce(
    coalesce(e.section_id, (select section_id from public.profiles where id = e.student_id)) = any (private.taught_sections()), false)
  then raise exception 'This entry is not in your sections.'; end if;
  if e.version <> seen_version then raise exception 'The student changed this entry. Open it again.'; end if;

  if decision = 'verified' then
    if e.status <> 'submitted' then raise exception 'This entry is not waiting for review.'; end if;
  elsif decision = 'returned' then
    if e.status not in ('submitted', 'verified') then raise exception 'This entry is not waiting for review.'; end if;
    if coalesce(trim(remark), '') = '' then raise exception 'Write what needs to change.'; end if;
  else
    raise exception 'Verify or return the entry.';
  end if;

  update public.entries set status = decision, review_comment = nullif(trim(remark), ''), reviewed_by = auth.uid(), reviewed_at = now()
    where id = entry;
end $$;
grant execute on function public.review_entry(uuid, int, text, text) to authenticated;

-- Topic ticks help the student. They do not move the bar.
alter table public.checklist_ticks enable row level security;
grant select, insert (requirement_id, item), delete on public.checklist_ticks to authenticated;
create policy "the student and their teachers read" on public.checklist_ticks for select to authenticated
  using (student_id = (select auth.uid())
    or exists (select 1 from public.profiles p where p.id = student_id and p.section_id = any ((select private.taught_sections())::uuid[])));
create policy "students tick real topics" on public.checklist_ticks for insert to authenticated
  with check (student_id = (select auth.uid()) and (select private.is_student())
    and exists (select 1 from public.requirements r where r.id = requirement_id and item = any (r.checklist)));
create policy "students untick" on public.checklist_ticks for delete to authenticated using (student_id = (select auth.uid()));

-- Progress. These views follow the access rules of the person who asks.
create view public.requirement_progress with (security_invoker = true) as
select p.id as student_id, r.id as requirement_id, r.course_code, r.track,
  coalesce(b.required_count, r.required_count) as required,
  coalesce(c.verified, 0)::int as verified,
  coalesce(w.waiting, 0)::int as waiting
from public.profiles p
cross join public.requirements r
left join public.sections s on s.id = p.section_id
left join public.batch_requirements b on b.batch_id = s.batch_id and b.requirement_id = r.id
left join (
  -- Case loads count different types, everything else counts entries.
  select student_id, requirement_id, count(distinct coalesce(case_load_type, entry_id::text)) as verified
  from public.entry_credits where active group by 1, 2
) c on c.student_id = p.id and c.requirement_id = r.id
left join (
  select coalesce(m.student_id, k.id, e.student_id) as student_id, e.requirement_id, count(*) as waiting
  from public.entries e
  left join public.group_members m on m.group_id = e.group_id
  left join public.profiles k on e.group_id is null and k.section_id = e.section_id
  where e.status = 'submitted' group by 1, 2
) w on w.student_id = p.id and w.requirement_id = r.id
where p.role = 'student' and (p.id = (select auth.uid()) or p.section_id = any ((select private.taught_sections())::uuid[]));

/* The average share, as a whole percent. Rounds down, so 100 means done. The tiny extra makes three thirds a whole. */
create function private.percent(share numeric) returns int language sql immutable set search_path = ''
  return floor(share * 100 + 0.000001)::int;
grant execute on function private.percent(numeric) to authenticated;

create view public.student_progress with (security_invoker = true) as
select student_id,
  private.percent(avg(least(verified, required)::numeric / required) filter (where track = 'PRC')) as prc,
  private.percent(avg(least(verified, required)::numeric / required) filter (where track = 'COLLEGE')) as college
from public.requirement_progress group by student_id;

create view public.course_progress with (security_invoker = true) as
select student_id, course_code, private.percent(avg(least(verified, required)::numeric / required)) as percent
from public.requirement_progress where track = 'COLLEGE' group by student_id, course_code;

grant select on public.requirement_progress, public.student_progress, public.course_progress to authenticated;
