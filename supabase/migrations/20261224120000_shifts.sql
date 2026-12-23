/* The shift of a duty. Empty when the student did not say. */
alter table public.duties add column shift text check (shift in ('Morning', 'Afternoon', 'Night'));
grant insert (shift), update (shift) on public.duties to authenticated;
