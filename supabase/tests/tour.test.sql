begin;
\ir setup.psql
select plan(6);

select tests.be('ana');
select is((select toured from public.profiles), false, 'the tour opens on the first visit');
select throws_ok($$ update public.profiles set toured = true $$, '42501', null, 'a student cannot change the profile itself');
select lives_ok($$ select public.end_tour() $$, 'a student ends the tour');
select is((select toured from public.profiles), true, 'and it does not open again');
select tests.be('ben');
select is((select toured from public.profiles), false, 'a classmate still gets it');
select set_config('role', 'anon', true);
select throws_ok($$ select public.end_tour() $$, '42501', null, 'a visitor without an account cannot end one');

select * from finish();
rollback;
