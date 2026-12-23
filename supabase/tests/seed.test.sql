begin;
\ir setup.psql
select plan(12);

select is((select count(*) from public.courses), 5::bigint, '5 courses');
select is((select count(*) from public.requirements), 37::bigint, '37 requirements');
select is((select count(*) from public.requirements where track = 'PRC'), 5::bigint, '5 of them are PRC');
select is((select sum(required_count) from public.requirements where track = 'PRC'), 15::bigint, 'PRC asks for 15 cases');
select is_empty($$ select id from public.requirements where description = '' $$, 'every requirement has a description');
select is_empty(
  $$ select r.id, f from public.requirements r, unnest(r.guidebook_fields || r.date_field) f
     where f is not null and not exists (select 1 from public.field_definitions d where d.key = f) $$,
  'every field a requirement uses is defined');
select is_empty(
  $$ select id from public.requirements where unit in ('case', 'activity', 'simulation') and date_field is null $$,
  'every case, activity and simulation asks for a date');
select is((select options from public.field_definitions where key = 'agency'),
  '["Cebu Doctors’ University Hospital (CDUH)", "Cebu North General Hospital (NorthGen)", "Cebu South General Hospital (SouthGen)", "Mactan Doctors Hospital (MactanDoc)"]'::jsonb,
  'the affiliated hospitals');
select is_empty($$ select key from public.field_definitions where required and key ilike '%nurse%' $$, 'the nurse on duty is optional');

select is_empty(
  $$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity $$,
  'every table has access rules switched on');
select is_empty(
  $$ select relname, p from pg_class, unnest(array['select', 'insert', 'update', 'delete', 'truncate']) p
     where relnamespace = 'public'::regnamespace and relkind in ('r', 'v') and has_table_privilege('anon', oid, p) $$,
  'a visitor who is not signed in can touch nothing');
select is_empty(
  $$ select proname from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and has_function_privilege('anon', oid, 'execute') $$,
  'a visitor who is not signed in can call nothing');

select * from finish();
rollback;
