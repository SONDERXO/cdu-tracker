/* Every student tracks their own work, also work that is done with a group or a class. So nobody needs a group, and one student never marks something for another. */
update public.requirements set scope = 'individual' where scope <> 'individual';
