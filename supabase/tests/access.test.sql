begin;
\ir setup.psql
select plan(27);
create temp table e (name text primary key, id uuid);
grant all on e to authenticated;
insert into e select 'ana', tests.log('ana', 'prc-dr-handled');
insert into e select 'carla', tests.log('carla', 'prc-dr-handled');
select tests.log('ana', 'prc-dr-assisted', 'draft');
insert into public.checklist_ticks (requirement_id, item) values ('ms-ortho', 'Types of casts');
select throws_ok($$ insert into public.checklist_ticks (requirement_id, item) values ('ms-ortho', 'Anything') $$, '42501', null, 'only real topics can be ticked');

-- Another student.
select tests.be('ben');
select is_empty('select * from public.entries', 'a student sees no entry of a classmate');
select is_empty('select * from public.checklist_ticks', 'nor their ticks');
select results_eq('select id from public.profiles', $$ values (tests.id('ben')) $$, 'nor their profile');
select results_eq('select distinct student_id from public.requirement_progress', $$ values (tests.id('ben')) $$, 'nor their progress');
update public.entries set signed_at = now();
delete from public.entries;
select tests.be('ana');
select is((select count(*) from public.entries where signed_at is null), 2::bigint, 'and cannot change or delete it');
select throws_ok($$ select public.review_entry((select id from e where name = 'ana'), 1, 'verified') $$, 'This entry is not in your sections.', 'a student cannot verify their own entry by calling the review directly');
select throws_ok($$ update public.profiles set role = 'teacher' $$, '42501', null, 'a student cannot become a teacher');
select throws_ok($$ update public.profiles set is_admin = true $$, '42501', null, 'or an admin');
update public.profiles set approved = true, section_id = '00000000-0000-0000-0000-00000000000b';
select results_eq('select approved, section_id from public.profiles', $$ values (false, '00000000-0000-0000-0000-00000000000a'::uuid) $$, 'or approve themselves or change section');
select throws_ok($$ insert into public.batches (name) values ('Mine') $$, '42501', null, 'or manage batches');

-- Teachers.
select tests.be('reyes');
select results_eq('select id from public.entries', $$ select id from e where name = 'ana' $$, 'a teacher sees what their section sent, and no drafts');
select is((select count(*) from public.student_progress), 2::bigint, 'a teacher sees the progress of their section only');
select is((select count(*) from public.profiles where role = 'student'), 2::bigint, 'a teacher sees the students of their section only');
select throws_ok($$ select public.review_entry((select id from e where name = 'carla'), 1, 'verified') $$, 'This entry is not in your sections.', 'a teacher cannot review another section');
update public.entries set signed_at = now();
select is((select count(*) from public.entries where signed_at is not null), 0::bigint, 'a teacher cannot edit a case');
select throws_ok($$ insert into public.entries (requirement_id, status) values ('prc-dr-handled', 'draft') $$, '42501', null, 'a teacher cannot log a case');
select throws_ok($$ insert into public.section_teachers values ('00000000-0000-0000-0000-00000000000b', auth.uid()) $$, '42501', null, 'a teacher cannot give themselves a section');
select throws_ok($$ insert into public.groups (section_id, course_code, name) values ('00000000-0000-0000-0000-00000000000b', 'MCN', 'X') $$, '42501', null, 'or make a group in another section');
insert into public.groups (id, section_id, course_code, name) values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'MCN', 'Group 1');
select throws_ok($$ insert into public.group_members (group_id, student_id) values ('00000000-0000-0000-0000-0000000000f1', tests.id('carla')) $$, 'This student is not in the section of the group.', 'or pull in a student of another section');

select tests.be('santos');
select is_empty('select * from public.entries', 'a teacher who is not approved sees no entries');
select is_empty('select * from public.student_progress', 'and no progress');
select throws_ok($$ select public.review_entry((select id from e where name = 'ana'), 1, 'verified') $$, 'This entry is not in your sections.', 'and cannot review');

-- Admin.
select tests.be('ada');
select is_empty('select * from public.entries', 'an admin cannot open the cases of students');
update public.profiles set approved = true where id = tests.id('santos');
select throws_ok($$ update public.batch_requirements set required_count = 0; insert into public.batch_requirements values ('00000000-0000-0000-0000-0000000000b1', 'prc-dr-handled', 0) $$, '23514', null, 'a required count is at least 1');
select tests.be('santos');
select is((select count(*) from public.entries), 1::bigint, 'an approved teacher sees their section');

-- Not signed in.
reset role;
set local role anon;
select throws_ok('select * from public.entries', '42501', null, 'a visitor sees nothing');

select * from finish();
rollback;
