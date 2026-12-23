/* The first sign-in with a school account of 8 digits makes a student. Everyone else can sign in, but gets no profile, so the site turns them away.
   Only Google proves that an address is theirs. Teachers do not have accounts yet. */
create function private.new_account() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email ~ '^[0-9]{8}@cdu\.edu\.ph$' and new.raw_app_meta_data ->> 'provider' = 'google' then
    insert into public.profiles (id, name, email, role)
      values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)), new.email, 'student');
  end if;
  return null;
end $$;
create trigger new_account after insert on auth.users for each row execute function private.new_account();

/* The first visit. After that, only an admin can move a student. */
create function public.choose_section(section uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_student() then raise exception 'Only a student picks a section.'; end if;
  if not exists (select 1 from public.sections where id = section) then raise exception 'Pick a section from the list.'; end if;
  update public.profiles set section_id = section where id = auth.uid() and section_id is null;
  if not found then raise exception 'You already have a section. Only an admin can move you.'; end if;
end $$;
grant execute on function public.choose_section(uuid) to authenticated;

/* Until a teacher has looked at a case, the student may take back a mistake. */
drop policy "students delete their own drafts" on public.entries;
create policy "students delete what no teacher has seen" on public.entries for delete to authenticated
  using (student_id = (select auth.uid()) and status in ('draft', 'submitted') and reviewed_at is null);
