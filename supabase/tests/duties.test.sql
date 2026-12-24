begin;
\ir setup.psql
select plan(15);

select tests.be('ana');
select lives_ok($$ insert into public.duties (day, area) values ('2027-01-15', 'OR'), ('2027-01-16', 'OR') $$, 'a student plans duty days');
select lives_ok($$ insert into public.duties (day, area) values ('2027-01-16', 'DR') on conflict (student_id, day) do update set day = excluded.day, area = excluded.area $$, 'and changes one, because a day has one duty');
select results_eq('select day, area from public.duties order by day', $$ values ('2027-01-15'::date, 'OR'), ('2027-01-16', 'DR') $$, 'both are saved');
select throws_ok($$ insert into public.duties (day, area) values ('2027-01-17', 'Anywhere') $$, '23514', null, 'the area must be on the list');
select throws_ok($$ insert into public.duties (student_id, day, area) values (tests.id('ben'), '2027-01-18', 'OR') $$, '42501', null, 'a student cannot plan for someone else');

select lives_ok($$ insert into public.duties (day, area, shift) values ('2027-01-19', 'OR', 'Night') on conflict (student_id, day) do update set day = excluded.day, area = excluded.area, shift = excluded.shift $$, 'a duty can have a shift');
select lives_ok($$ update public.duties set area = 'GER' where day = '2027-01-19' $$, 'a duty can be in a nursing home');
select lives_ok($$ insert into public.duties (day, area, hospital) values ('2027-01-19', 'OR', 'Mactan Doctors Hospital (MactanDoc)') on conflict (student_id, day) do update set area = excluded.area, hospital = excluded.hospital $$, 'and it can have a hospital');
select throws_ok($$ update public.duties set hospital = repeat('x', 121) $$, '23514', null, 'a name that is not endless');
select throws_ok($$ update public.duties set shift = 'Sometimes' $$, '23514', null, 'the shift must be on the list');
select lives_ok($$ delete from public.duties where day = '2027-01-19' $$, 'and it goes with its day');

select tests.be('ben');
delete from public.duties;
select is_empty('select * from public.duties', 'a classmate sees nothing');
select tests.be('reyes');
select is_empty('select * from public.duties', 'nor does a teacher');
select throws_ok($$ insert into public.duties (day, area) values ('2027-01-15', 'OR') $$, '42501', null, 'and a teacher has no duty days here');

select tests.be('ana');
delete from public.duties where day = '2027-01-15';
select results_eq('select day from public.duties', $$ values ('2027-01-16'::date) $$, 'a student removes a day, and nobody else could');

select * from finish();
rollback;
