begin;
\ir setup.psql
select plan(6);

select tests.be('ana');
select results_eq('select color, dark from public.profiles', $$ values ('blue', false) $$, 'everyone starts with blue and light');
select lives_ok($$ select public.set_look('teal', true) $$, 'a student changes their look');
select results_eq('select color, dark from public.profiles', $$ values ('teal', true) $$, 'and it is saved');
select throws_ok($$ select public.set_look('red', false) $$, '23514', null, 'the color must be on the list');
select throws_ok($$ update public.profiles set color = 'rust' $$, '42501', null, 'there is no other way to change it');
select tests.be('ben');
select results_eq('select color, dark from public.profiles', $$ values ('blue', false) $$, 'a classmate keeps their own look');

select * from finish();
rollback;
