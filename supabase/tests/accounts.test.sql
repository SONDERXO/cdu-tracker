begin;
\ir setup.psql
select plan(12);

-- What Google sends when someone signs in for the first time.
create function tests.joins(who text, address text, provider text default 'google', called text default null) returns void language sql as $$
  insert into tests.people (name) values (who);
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
    values (tests.id(who), address, jsonb_build_object('provider', provider), jsonb_strip_nulls(jsonb_build_object('full_name', called)));
$$;
select tests.joins('new', '90000001@cdu.edu.ph', called => 'Nina Sample');
select tests.joins('nameless', '90000002@cdu.edu.ph');
select tests.joins('staff', 'nsample@cdu.edu.ph');
select tests.joins('outsider', '90000003@example.test');
select tests.joins('lookalike', '90000003@cdu.edu.ph.example.test');
select tests.joins('password', '90000004@cdu.edu.ph', 'email');

select results_eq($$ select name, role, approved, is_admin, section_id from public.profiles where id = tests.id('new') $$,
  $$ values ('Nina Sample', 'student', false, false, null::uuid) $$, 'a school account with 8 digits becomes a student without a section');
select is((select name from public.profiles where id = tests.id('nameless')), '90000002', 'without a name, the number is used');
select is_empty($$ select 1 from public.profiles where id = tests.id('staff') $$, 'any other school address gets no student account');
select is_empty($$ select 1 from public.profiles where id = tests.id('outsider') $$, 'nor does an address outside the school');
select is_empty($$ select 1 from public.profiles where id = tests.id('lookalike') $$, 'nor one that only contains the school address');
select is_empty($$ select 1 from public.profiles where id = tests.id('password') $$, 'nor someone who typed a school address without proving it is theirs');

select tests.be('new');
select throws_ok($$ select public.choose_section('00000000-0000-0000-0000-0000000000ff') $$, 'Pick a section from the list.', 'the section must exist');
select lives_ok($$ select public.choose_section('00000000-0000-0000-0000-00000000000a') $$, 'a student picks a section');
select is((select section_id from public.profiles), '00000000-0000-0000-0000-00000000000a'::uuid, 'and it is saved');
select throws_ok($$ select public.choose_section('00000000-0000-0000-0000-00000000000b') $$, 'You already have a section. Only an admin can move you.', 'but only once');
select tests.be('santos');
select throws_ok($$ select public.choose_section('00000000-0000-0000-0000-00000000000a') $$, 'Only a student picks a section.', 'a teacher cannot pick one');
select tests.be('outsider');
select throws_ok($$ select public.choose_section('00000000-0000-0000-0000-00000000000a') $$, 'Only a student picks a section.', 'nor can someone without a student account');

select * from finish();
rollback;
