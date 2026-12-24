/* The hospital of a duty, from the same list as a case or typed. Empty when the student did not say. */
alter table public.duties add column hospital text check (char_length(hospital) between 1 and 120);
grant insert (hospital), update (hospital) on public.duties to authenticated;
