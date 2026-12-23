begin;
\ir setup.psql
select plan(9);

select tests.be('ana');
select lives_ok($$ insert into public.todos (text, day) values ('Buy a pink notebook', '2027-01-22'), ('Print the form', null) $$, 'a student adds to-dos, with or without a date');
select lives_ok($$ update public.todos set done_at = now() where text = 'Print the form' $$, 'and ticks one off');
select throws_ok($$ insert into public.todos (text) values ('   ') $$, '23514', null, 'an empty one is refused');
select throws_ok($$ insert into public.todos (text) values (repeat('x', 201)) $$, '23514', null, 'and a very long one too');
select throws_ok($$ insert into public.todos (student_id, text) values (tests.id('ben'), 'Hello') $$, '42501', null, 'a student cannot add one for someone else');

select tests.be('ben');
update public.todos set done_at = now();
delete from public.todos;
select is_empty('select * from public.todos', 'a classmate sees nothing');
select tests.be('reyes');
select throws_ok($$ insert into public.todos (text) values ('Hello') $$, '42501', null, 'a teacher has no to-dos here');

select tests.be('ana');
select is((select count(*) from public.todos where done_at is null), 1::bigint, 'nobody else could change them');
delete from public.todos;
select is_empty('select * from public.todos', 'the student can remove them');

select * from finish();
rollback;
