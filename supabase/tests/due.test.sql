begin;
\ir setup.psql
select plan(8);

select tests.be('ana');
select lives_ok($$ insert into public.due_dates (requirement_id, day) values ('ms-er', '2027-01-22') $$, 'a student sets a due date');
select lives_ok($$ insert into public.due_dates (requirement_id, day) values ('ms-er', '2027-01-25') on conflict (student_id, requirement_id) do update set requirement_id = excluded.requirement_id, day = excluded.day $$, 'and moves it');
select results_eq('select requirement_id, day from public.due_dates', $$ values ('ms-er', '2027-01-25'::date) $$, 'one date per requirement');
select throws_ok($$ insert into public.due_dates (student_id, requirement_id, day) values (tests.id('ben'), 'ms-er', '2027-01-22') $$, '42501', null, 'a student cannot set one for someone else');

select tests.be('ben');
delete from public.due_dates;
select is_empty('select * from public.due_dates', 'a classmate sees nothing');
select tests.be('reyes');
select throws_ok($$ insert into public.due_dates (requirement_id, day) values ('ms-er', '2027-01-22') $$, '42501', null, 'a teacher has no due dates here');

select tests.be('ana');
select isnt_empty('select * from public.due_dates', 'nobody else could remove it');
delete from public.due_dates;
select is_empty('select * from public.due_dates', 'the student can');

select * from finish();
rollback;
