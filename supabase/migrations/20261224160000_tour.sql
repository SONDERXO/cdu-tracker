/* The tour (`/start`) opens by itself once, right after the first sign-in. After that a student finds it on Settings. */
alter table public.profiles add column toured boolean not null default false;

create function public.end_tour() returns void language sql security definer set search_path = '' as $$
  update public.profiles set toured = true where id = auth.uid();
$$;
grant execute on function public.end_tour() to authenticated;
