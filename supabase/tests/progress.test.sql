begin;
\ir setup.psql
select plan(20);
-- No requirement is shared now. The rules for shared work are still in the database, so they stay tested.
update public.requirements set scope = 'group' where id = 'mcn-ob-gyne-case-study';
update public.requirements set scope = 'class' where id = 'chn-survey';

-- The worked example in the brief.
select tests.verified('ana', 'prc-dr-handled', 3);
select tests.verified('ana', 'prc-dr-assisted', 1);
select tests.verified('ana', 'prc-dr-cord-care', 2);
select tests.verified('ana', 'prc-or-circulating', 1);
select tests.be('ana');
select is((select prc from public.student_progress), 46, 'the worked example gives 46%');
select is((select college from public.student_progress), 0, 'PRC cases do not move the College bar');

select tests.log('ana', 'prc-or-major');
select is((select prc from public.student_progress), 46, 'a waiting case does not move the bar');
select results_eq($$ select verified, waiting from public.requirement_progress where requirement_id = 'prc-or-major' $$,
  $$ values (0, 1) $$, 'a waiting case shows as waiting');

select tests.verified('ana', 'prc-dr-handled');
select tests.be('ana');
select results_eq($$ select verified, required from public.requirement_progress where requirement_id = 'prc-dr-handled' $$,
  $$ values (4, 3) $$, 'extra cases stay on record as 4 of 3');
select is((select prc from public.student_progress), 46, 'extra cases never push the bar further');

-- All of one course.
select tests.verified('ben', 'psych-journal');
select tests.verified('ben', 'psych-group-therapy');
select tests.verified('ben', 'psych-ward-activity');
select tests.be('ben');
select is((select percent from public.course_progress where course_code = 'PSYCH'), 75, 'a course bar covers only its own requirements');
select is((select college from public.student_progress), 9, 'the College bar is the average of all 32, rounded down');

-- Case loads count different types.
select tests.verified('ana', 'chn-case-loads', 2);
select tests.be('ana');
select is((select verified from public.requirement_progress where requirement_id = 'chn-case-loads'), 1, 'two case loads of one type count once');

-- Every PRC case done.
select tests.verified('carla', r.id, r.required_count) from public.requirements r where r.track = 'PRC';
select tests.be('carla');
select is((select prc from public.student_progress), 100, 'the bar shows 100% when everything is done');

-- Counts per batch.
select tests.be('ada');
insert into public.batch_requirements values ('00000000-0000-0000-0000-0000000000b2', 'prc-dr-handled', 6);
select tests.be('carla');
select is((select required from public.requirement_progress where requirement_id = 'prc-dr-handled'), 6, 'an admin can change a count for one batch');
select is((select prc from public.student_progress), 90, 'and the bar follows');
select tests.be('ana');
select is((select required from public.requirement_progress where requirement_id = 'prc-dr-handled'), 3, 'the other batch keeps its count');

-- Group and class credit.
select tests.be('reyes');
insert into public.groups (id, section_id, course_code, name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'MCN', 'Group 1');
insert into public.group_members (group_id, student_id) values ('00000000-0000-0000-0000-0000000000f1', tests.id('ana'));
select tests.verified('ana', 'mcn-ob-gyne-case-study');
select tests.verified('ana', 'chn-survey');
create temp view group_work as select student_id, requirement_id, verified from public.requirement_progress
  where requirement_id in ('mcn-ob-gyne-case-study', 'chn-survey') and verified > 0;
reset role;
alter view group_work set (security_invoker = true);
grant select on group_work to authenticated;
select tests.be('reyes');
select results_eq($$ select requirement_id from group_work where student_id = tests.id('ben') $$, $$ values ('chn-survey') $$,
  'class work counts for the whole section, group work only for the group');
insert into public.group_members (group_id, student_id) values ('00000000-0000-0000-0000-0000000000f1', tests.id('ben'));
select is((select count(*) from group_work where student_id = tests.id('ben')), 2::bigint, 'a member added later gets the credit too');
select tests.be('carla');
select is_empty('select * from group_work', 'nobody in another section gets it');

-- Changing section.
select tests.be('ada');
update public.profiles set section_id = '00000000-0000-0000-0000-00000000000b' where id = tests.id('ana');
select tests.be('ana');
select is((select count(*) from group_work), 2::bigint, 'credit stays with a student who changes section');
select is((select count(*) from public.entries where requirement_id in ('mcn-ob-gyne-case-study', 'chn-survey')), 2::bigint, 'and the student can still open the work');

-- Editing takes the credit back until the teacher looks again.
select tests.be('ben');
select is((select count(*) from group_work), 2::bigint, 'before the edit');
select tests.be('ana');
update public.entries set signed_at = now() where requirement_id = 'chn-survey';
select tests.be('ben');
select results_eq($$ select requirement_id from group_work $$, $$ values ('mcn-ob-gyne-case-study') $$, 'an edited entry stops counting until it is verified again');

select * from finish();
rollback;
