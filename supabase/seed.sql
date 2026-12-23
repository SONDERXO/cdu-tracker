-- For this computer only: invented sections, and two practice students for the buttons on the login page. Hosted projects never get this file.
insert into public.batches (id, name) select ('00000000-0000-4000-8000-00000000000' || y)::uuid, 'Batch ' || 2031 - y from generate_series(1, 4) y;
insert into public.sections (batch_id, name, year_level)
  select b.id, l, y from generate_series(1, 4) y join public.batches b on b.name = 'Batch ' || 2031 - y cross join unnest(array['A', 'B', 'C', 'D', 'E', 'F']) l;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated', email, extensions.crypt('practice', extensions.gen_salt('bf')), now(),
  '{"provider":"google","providers":["google","email"]}', jsonb_build_object('full_name', name), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-8000-0000000000a1', '00000001@cdu.edu.ph', 'Mika Reyes'),
  ('00000000-0000-4000-8000-0000000000a2', '00000002@cdu.edu.ph', 'Nina Sample')) as t (id, email, name);
insert into auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  select id, id::text, 'email', jsonb_build_object('sub', id, 'email', email), now(), now(), now() from auth.users;

-- Mika knows the site. Nina gets the tour.
update public.profiles set section_id = (select id from public.sections where year_level = 3 and name = 'B'), toured = true where name = 'Mika Reyes';

-- Mika's cases, as in the approved mockups.
insert into public.entries (student_id, requirement_id, status, occurred_at, signed_at, fields)
select '00000000-0000-4000-8000-0000000000a1', req, state, now() - ago::interval, now() - ago::interval + signed::interval, fields::jsonb
from (values
  ('prc-or-circulating', 'submitted', '5 days', null, '{"operationPerformed":"Hernia repair","orNurseOnDuty":"L. Abad, RN","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-handled', 'submitted', '57 days', '45 minutes', '{"agency":"Cebu Doctors’ University Hospital (CDUH)","nurseOnDuty":"R. Cortez, RN","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-handled', 'submitted', '50 days', '2 hours', '{"agency":"Cebu Doctors’ University Hospital (CDUH)","nurseOnDuty":"R. Cortez, RN","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-handled', 'submitted', '43 days', '1 hour', '{"agency":"Mactan Doctors Hospital (MactanDoc)","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-assisted', 'submitted', '43 days', '3 hours', '{"agency":"Mactan Doctors Hospital (MactanDoc)","deliveryType":"Cesarean section","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-assisted', 'submitted', '18 hours 36 minutes', null, '{"agency":"Cebu Doctors’ University Hospital (CDUH)","deliveryType":"Normal spontaneous vaginal delivery","nurseOnDuty":"R. Cortez, RN","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-cord-care', 'submitted', '57 days', '1 hour', '{"agency":"Cebu Doctors’ University Hospital (CDUH)","clinicalTeacher":"D. Ramos"}'),
  ('prc-dr-cord-care', 'submitted', '50 days', '1 hour', '{"agency":"Cebu Doctors’ University Hospital (CDUH)","clinicalTeacher":"D. Ramos"}'),
  ('mcn-cord-dressing', 'submitted', '30 days', null, '{"supervisor":"R. Cortez, RN"}'),
  ('mcn-apgar', 'submitted', '29 days', null, '{"score1":"8","score5":"9","score10":"10"}'),
  ('chn-wound', 'submitted', '20 days', null, '{"areaAffected":"Left knee","woundType":"Abrasion"}'),
  ('chn-case-loads', 'draft', null, null, '{"caseLoadType":"Morbid","pov1Date":"2026-12-07"}')
) as t (req, state, ago, signed, fields);
insert into public.checklist_ticks (student_id, requirement_id, item)
  select '00000000-0000-4000-8000-0000000000a1', id, x from public.requirements, unnest(checklist[1:5]) x where id = 'ms-er';

insert into public.duties (student_id, day, area, shift) select '00000000-0000-4000-8000-0000000000a1', (now() at time zone 'Asia/Manila')::date + ago, area, shift
  from (values (-5, 'OR', 'Morning'), (-4, 'OR', 'Morning'), (2, 'OR', 'Morning'), (3, 'OR', 'Morning'), (5, 'DR', 'Night'), (6, 'DR', 'Night'), (12, 'CHN', null), (13, 'CHN', null), (19, 'PSY', 'Afternoon'), (26, 'MS', null)) t (ago, area, shift);

insert into public.due_dates (student_id, requirement_id, day) values
  ('00000000-0000-4000-8000-0000000000a1', 'mcn-ob-gyne-case-study', (now() at time zone 'Asia/Manila')::date + 9);

insert into public.todos (student_id, text, day) values
  ('00000000-0000-4000-8000-0000000000a1', 'Buy a new pink notebook', (now() at time zone 'Asia/Manila')::date + 4),
  ('00000000-0000-4000-8000-0000000000a1', 'Ask for the duty schedule', null);
