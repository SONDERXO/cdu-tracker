begin;
\ir setup.psql
select plan(14);
delete from public.scores; -- real ones on this computer; the rollback brings them back
update public.profiles set name = 'Ana Marie de la Cruz' where id = tests.id('ana');
update public.profiles set name = 'Ben' where id = tests.id('ben');
update public.profiles set name = '90000002' where id = tests.id('carla');

select tests.be('ana');
select is_empty('select * from public.top_scores()', 'nobody has played yet');
select lives_ok('select public.save_score(12)', 'a student saves a score');
select lives_ok('select public.save_score(5)', 'and a lower one later');
select results_eq('select * from public.top_scores()', $$ values (1, 'Ana C.', 12, true) $$, 'only the best one counts, with the first name and one letter');
select throws_ok('select public.save_score(0)', '23514', null, 'no apples is not a score');
select throws_ok('select public.save_score(100000)', '23514', null, 'nor is a number nobody can reach');
select throws_ok('select * from public.scores', '42501', null, 'the table itself is closed');
select throws_ok($$ insert into public.scores (best) values (50) $$, '42501', null, 'also for writing');

select tests.be('ben');
select public.save_score(12);
select tests.be('carla');
select public.save_score(20);
select results_eq('select * from public.top_scores()', $$ values (1, 'A student', 20, true), (2, 'Ana C.', 12, false), (2, 'Ben', 12, false) $$,
  'the highest is first, a tie shares its place, and a student number is never shown');

select tests.be('reyes');
select throws_ok('select public.save_score(3)', 'Only a student can save a score.', 'a teacher does not play along');
select is_empty('select * from public.top_scores()', 'nor sees the list');
select set_config('role', 'anon', true);
select throws_ok('select * from public.top_scores()', '42501', null, 'without an account there is no list');
select set_config('role', 'postgres', true);

-- Eleven more students, all better than Ana.
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000001' || lpad(n::text, 2, '0'))::uuid, n || '@example.test' from generate_series(1, 11) n;
insert into public.profiles (id, name, email, role) select id, 'Extra', email, 'student' from auth.users where email ~ '^[0-9]+@example';
insert into public.scores (student_id, best) select id, 100 from public.profiles where name = 'Extra';
select tests.be('ana');
select is((select count(*) from public.top_scores())::int, 11, 'the list has ten lines, and one for who asks');
select results_eq('select place, best from public.top_scores() where me', $$ values (13, 12) $$, 'with the real place');

select * from finish();
rollback;
