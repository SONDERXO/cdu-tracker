/* A case from the student's Excel tracker. That file has only counts, so the date and the details can be missing. It counts, and the student can fill it in later. */
alter table public.entries add column carried boolean not null default false;
-- No update: a case that was logged here cannot become one that skips the checks.
grant insert (carried) on public.entries to authenticated;

/* The same checks as before. Only the last one, for what is missing, skips these cases. */
create or replace function private.check_entry(e public.entries, r public.requirements) returns void language plpgsql stable set search_path = '' as $$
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

  if e.status = 'draft' or e.carried then return; end if;
  select string_agg(d.label, ', ' order by d.position) into missing from public.field_definitions d
    where (d.key = r.date_field and e.occurred_at is null)
      or (d.key = any (r.guidebook_fields) and (d.required or (r.unit = 'caseLoad' and d.type = 'date')) and coalesce(e.fields ->> d.key, '') = '');
  if missing is not null then raise exception 'Fill in: %.', missing; end if;
end $$;
