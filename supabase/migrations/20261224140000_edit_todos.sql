/* A student can also change the words and the date of a to-do. The policy from the todos migration already keeps it to their own. */
grant update (text, day) on public.todos to authenticated;
