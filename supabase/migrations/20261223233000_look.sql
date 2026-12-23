/* The color and the light or dark mode of the site, chosen by each person. The colors themselves are in app/globals.css. */
alter table public.profiles
  add column color text not null default 'blue' check (color in ('blue', 'teal', 'green', 'berry', 'rust', 'slate')),
  add column dark boolean not null default false;

create function public.set_look(new_color text, new_dark boolean) returns void language sql security definer set search_path = '' as $$
  update public.profiles set color = new_color, dark = new_dark where id = auth.uid();
$$;
grant execute on function public.set_look(text, boolean) to authenticated;
