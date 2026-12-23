begin;
\ir setup.psql
select plan(37);
create temp table e (name text primary key, id uuid);
grant all on e to authenticated;

-- A student's own changes.
select throws_ok($$ select tests.log('ana', 'prc-dr-handled', 'verified') $$, 'A new entry is a draft or is sent to your teacher.', 'a student cannot add a verified entry');
insert into e select 'draft', tests.log('ana', 'prc-dr-handled', 'draft');
select throws_ok($$ update public.entries set status = 'verified' $$, 'Only a teacher can verify or return an entry.', 'a student cannot verify their own entry');
select throws_ok($$ update public.entries set reviewed_by = auth.uid() $$, '42501', null, 'a student cannot sign as the reviewer');
select throws_ok($$ update public.entries set student_id = tests.id('ben') $$, '42501', null, 'a student cannot hand an entry to someone else');
select throws_ok($$ insert into public.entries (student_id, requirement_id, status) values (tests.id('ben'), 'prc-dr-handled', 'draft') $$, '42501', null, 'a student cannot add an entry for someone else');
select throws_ok($$ insert into public.entry_credits (entry_id, student_id, requirement_id) select id, auth.uid(), 'prc-dr-handled' from e $$, '42501', null, 'a student cannot give themselves credit');

update public.entries set status = 'submitted' where id = (select id from e where name = 'draft');
select is((select status from public.entries where id = (select id from e where name = 'draft')), 'submitted', 'a draft can be sent');
select throws_ok($$ update public.entries set status = 'draft' $$, 'An entry that was sent cannot become a draft again.', 'a sent entry stays on record');
insert into e select 'mistake', tests.log('ana', 'prc-dr-handled');
select tests.log('ana', 'prc-dr-handled', 'draft');
delete from public.entries where id <> (select id from e where name = 'draft');
select is((select count(*) from public.entries), 1::bigint, 'a draft can be deleted, and so can a case logged by mistake');

-- What an entry may hold.
select throws_ok($$ select tests.log('ana', 'prc-dr-handled', 'draft', '{"motherName": "Example"}') $$, 'This requirement has no field called motherName.', 'unknown fields are refused, so names and addresses have no place');
select throws_ok($$ select tests.log('ana', 'prc-dr-handled', 'draft', '{"motherInitials": "Example Person"}') $$, 'Use initials only, such as M.S.', 'a full name is refused');
select throws_ok($$ select tests.log('ana', 'prc-dr-cord-care', 'draft', '{"babySexAndLastNameInitial": "Baby Boy Example"}') $$, 'Write only the baby''s sex and last initial, such as Baby Boy A.', 'so is the last name of a baby');
select lives_ok($$ select tests.log('ana', 'prc-dr-cord-care', 'draft', '{"babySexAndLastNameInitial": "Baby Boy A."}') $$, 'the sex and the last initial of a baby are fine');
select lives_ok($$ select tests.log('ana', 'prc-dr-handled', 'draft', '{"motherInitials": "M. Ñ.", "agency": "Another hospital"}') $$, 'initials are fine, and so is another hospital');
select throws_ok($$ select tests.log('ana', 'chn-case-loads', 'draft', '{"caseLoadType": "Anything"}') $$, 'Pick one of the choices for Case load type.', 'a choice must be on the list');
select throws_ok($$ insert into public.entries (requirement_id, status, occurred_at) values ('ms-or-minor', 'submitted', now()) $$, 'Fill in: Operation performed.', 'a sent entry needs its required fields');
select lives_ok($$ insert into public.entries (requirement_id, status) values ('ms-or-minor', 'draft') $$, 'a draft does not');
select throws_ok($$ insert into public.entries (requirement_id, status) values ('prc-dr-handled', 'submitted') $$, 'Fill in: Date and time of delivery.', 'a sent case needs its date');
select throws_ok($$ insert into public.entries (requirement_id, status, occurred_at) values ('prc-dr-handled', 'draft', now() + interval '1 day') $$, 'That date is in the future. Pick the day it happened.', 'a case cannot be in the future');
select throws_ok($$ select tests.log('ana', 'chn-case-loads', 'submitted', '{"soapie2Date": ""}') $$, 'Fill in: SOAPIE 2 date.', 'a case load needs all four dates');
select lives_ok($$ select tests.log('ana', r) from unnest(array['mcn-ob-gyne-case-study', 'psych-case-study', 'research', 'chn-survey', 'chn-bench-conference']) r $$, 'a student marks work done with others for themselves, without a group');
select lives_ok($$ select tests.log('ben', 'chn-survey') $$, 'a classmate marks their own');
select results_eq($$ select distinct student_id from public.entries $$, $$ values (tests.id('ben')) $$, 'and does not see the one of ana');
select tests.log('ana', 'psych-journal', 'draft');
select throws_ok($$ select tests.log('ana', 'psych-journal', 'draft') $$, 'There is already an entry for this. Open that one instead.', 'a document has one entry');

-- The teacher's review.
insert into e select 'case', tests.log('ana', 'prc-dr-assisted');
select tests.be('reyes');
select throws_ok($$ select public.review_entry((select id from e where name = 'case'), 1, 'returned', '  ') $$, 'Write what needs to change.', 'returning needs a comment');
select throws_ok($$ select public.review_entry((select id from e where name = 'case'), 1, 'draft') $$, 'Verify or return the entry.', 'a review verifies or returns');
select tests.be('ana');
update public.entries set signed_at = now() where id = (select id from e where name = 'case');
select tests.be('reyes');
select throws_ok($$ select public.review_entry((select id from e where name = 'case'), 1, 'verified') $$, 'The student changed this entry. Open it again.', 'a teacher cannot verify what they have not seen');
select tests.review('reyes', (select id from e where name = 'case'), 'returned', 'Please correct the date.');
select tests.be('ana');
select results_eq($$ select status, review_comment, reviewed_by from public.entries where id = (select id from e where name = 'case') $$,
  $$ values ('returned', 'Please correct the date.', tests.id('reyes')) $$, 'the student sees why it came back');
select tests.be('reyes');
select throws_ok($$ select public.review_entry((select id from e where name = 'case'), 3, 'verified') $$, 'This entry is not waiting for review.', 'a returned entry must be sent again first');
select tests.be('ana');
update public.entries set status = 'submitted' where id = (select id from e where name = 'case');
select tests.review('reyes', (select id from e where name = 'case'));
select tests.review('reyes', (select id from e where name = 'case'), 'returned', 'Verified by mistake.');
select tests.be('ana');
select is((select verified from public.requirement_progress where requirement_id = 'prc-dr-assisted'), 0, 'a teacher can take back a verified entry');
update public.entries set status = 'submitted' where id = (select id from e where name = 'case');
select tests.review('reyes', (select id from e where name = 'case'));
select tests.be('ana');
update public.entries set status = 'verified', signed_at = now() where id = (select id from e where name = 'case');
select is((select status from public.entries where id = (select id from e where name = 'case')), 'submitted', 'editing a verified entry sends it back to the teacher');

-- Once a teacher has looked at a case, it stays.
insert into e select 'seen', tests.log('ana', 'prc-or-major');
select tests.review('reyes', (select id from e where name = 'seen'), 'returned', 'Check the date.');
select tests.be('ana');
update public.entries set status = 'submitted' where id = (select id from e where name = 'seen');
delete from public.entries where id = (select id from e where name = 'seen');
select is((select count(*) from public.entries where id = (select id from e where name = 'seen')), 1::bigint, 'a case a teacher has looked at cannot be deleted');

-- Cases from the Excel tracker have no date and no details yet.
select tests.be('ben');
select lives_ok($$ insert into public.entries (requirement_id, status, carried) values ('prc-or-major', 'submitted', true), ('prc-or-major', 'submitted', true) $$, 'a case from Excel needs no date and no details');
select throws_ok($$ insert into public.entries (requirement_id, status, carried, fields) values ('prc-dr-handled', 'submitted', true, '{"motherInitials": "Example Person"}') $$, 'Use initials only, such as M.S.', 'but it takes no full name');
select throws_ok($$ update public.entries set carried = true $$, '42501', null, 'a case that was logged here cannot skip the checks later');
select tests.be('ana');
select is((select count(*) from public.entries where carried), 0::bigint, 'a classmate does not see what came from Excel');
select tests.be('ben');
delete from public.entries where carried and occurred_at is null and fields = '{}';
select is((select count(*) from public.entries where carried), 0::bigint, 'an import can be taken back');

select * from finish();
rollback;
