/* Duty in a nursing home, for the Gerontology course. The names are in lib/duty.ts. */
alter table public.duties drop constraint duties_area_check;
alter table public.duties add constraint duties_area_check check (area in ('OR', 'DR', 'MS', 'CHN', 'PSY', 'GER', 'RES'));
