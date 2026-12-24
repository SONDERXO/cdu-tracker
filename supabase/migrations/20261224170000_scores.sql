/* The apple game (`/play`): the best score of each student, and the list of the highest ones.
   The table is closed. This list is the only place where students see each other, so it gives a first name, one letter and the score, and nothing else.
   shortcut: the game runs in the browser, so the score is taken at its word. Check it on the server if anything ever depends on it. */
create table public.scores (
  student_id uuid primary key references public.profiles on delete cascade,
  best int not null check (best between 1 and 9999),
  set_at timestamptz not null default now()
);
alter table public.scores enable row level security;

create function public.save_score(score int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_student() then raise exception 'Only a student can save a score.'; end if;
  insert into public.scores as s (student_id, best) values (auth.uid(), score)
    on conflict (student_id) do update set best = excluded.best, set_at = now() where excluded.best > s.best;
end $$;

/* The ten highest, and the student who asks. Someone without a name has their student number there, which stays private. */
create function public.top_scores() returns table (place int, name text, best int, me boolean) language sql stable security definer set search_path = '' as $$
  select t.place, t.name, t.best, t.me from (
    select rank() over (order by s.best desc)::int as place, row_number() over (order by s.best desc, s.set_at) as line, s.best, s.student_id = auth.uid() as me,
      case when p.name ~ '[0-9]' then 'A student' else regexp_replace(trim(p.name), '^(\S+)\s(?:.*\s)?(\S)\S*$', '\1 \2.') end as name
    from public.scores s join public.profiles p on p.id = s.student_id
  ) t where private.is_student() and (t.line <= 10 or t.me) order by t.line;
$$;
grant execute on function public.save_score(int), public.top_scores() to authenticated;
