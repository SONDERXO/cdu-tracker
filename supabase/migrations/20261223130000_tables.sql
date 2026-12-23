-- Nothing is open by default. Each table below grants exactly what the site needs.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- Helpers for the access rules. The site cannot call this schema.
create schema private;
grant usage on schema private to authenticated;

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name <> '')
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches,
  name text not null check (name <> ''),
  year_level int not null check (year_level between 1 and 4),
  unique (batch_id, name)
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (name <> ''),
  email text not null unique,
  role text not null check (role in ('student', 'teacher')),
  approved boolean not null default false, -- teachers only
  is_admin boolean not null default false,
  section_id uuid references public.sections, -- students only
  check (role = 'student' or section_id is null),
  check (role = 'teacher' or not is_admin)
);
create index on public.profiles (section_id);

create table public.section_teachers (
  section_id uuid references public.sections on delete cascade,
  teacher_id uuid references public.profiles on delete cascade,
  primary key (section_id, teacher_id)
);
create index on public.section_teachers (teacher_id);

create table public.courses (
  code text primary key,
  position int not null,
  name text not null,
  level text
);

create table public.field_definitions (
  key text primary key,
  position int not null,
  label text not null,
  type text not null check (type in ('text', 'textarea', 'number', 'boolean', 'date', 'datetime', 'select', 'selectOrOther')),
  required boolean not null,
  sensitive boolean not null, -- can identify a patient
  options jsonb,
  check (options is not null or type not in ('select', 'selectOrOther'))
);

create table public.requirements (
  id text primary key,
  position int not null,
  course_code text not null references public.courses,
  track text not null check (track in ('PRC', 'COLLEGE')),
  name text not null,
  required_count int not null check (required_count >= 1),
  unit text not null check (unit in ('case', 'activity', 'simulation', 'caseLoad', 'document', 'checklist')),
  scope text not null check (scope in ('individual', 'group', 'class')),
  description text not null,
  rules text[] not null,
  suggested_examples text[] not null, -- not from the College: label them as examples
  date_field text references public.field_definitions, -- asked first, saved in entries.occurred_at
  guidebook_fields text[] not null, -- saved in entries.fields
  checklist text[] not null,
  case_load_types text[] not null,
  document_contents text[] not null,
  proof text,
  prc_competency_form text
);
create index on public.requirements (course_code);

create table public.batch_requirements (
  batch_id uuid references public.batches on delete cascade,
  requirement_id text references public.requirements,
  required_count int not null check (required_count >= 1),
  primary key (batch_id, requirement_id)
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections,
  course_code text not null references public.courses,
  name text not null check (name <> ''),
  unique (section_id, course_code, name),
  unique (id, section_id, course_code)
);

-- section_id and course_code are copied from the group, so a student has one group per course in a section.
create table public.group_members (
  group_id uuid,
  student_id uuid references public.profiles on delete cascade,
  section_id uuid not null,
  course_code text not null,
  primary key (group_id, student_id),
  unique (student_id, section_id, course_code),
  foreign key (group_id, section_id, course_code) references public.groups (id, section_id, course_code) on delete cascade
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  requirement_id text not null references public.requirements,
  student_id uuid not null default auth.uid() references public.profiles on delete cascade,
  group_id uuid references public.groups, -- group work only
  section_id uuid references public.sections, -- group and class work only
  status text not null default 'draft' check (status in ('draft', 'submitted', 'verified', 'returned')),
  occurred_at timestamptz,
  signed_at timestamptz,
  fields jsonb not null default '{}' check (jsonb_typeof(fields) = 'object' and length(fields::text) <= 8000),
  version int not null default 1, -- goes up with every change, so a teacher never verifies something they have not seen
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles on delete set null,
  reviewed_at timestamptz,
  review_comment text check (length(review_comment) <= 1000)
);
create index on public.entries (student_id, requirement_id);
create index on public.entries (group_id);
create index on public.entries (section_id, status);
create index on public.entries (requirement_id);
create index on public.entries (reviewed_by);
comment on column public.entries.fields is 'Can identify a patient: initials, case numbers and admission numbers.';

-- Who gets credit for an entry. Kept apart from the entry, so class work stays with a student who changes section.
create table public.entry_credits (
  entry_id uuid references public.entries on delete cascade,
  student_id uuid references public.profiles on delete cascade,
  requirement_id text not null references public.requirements,
  case_load_type text,
  active boolean not null default true, -- false while a verified entry is being checked again
  primary key (entry_id, student_id)
);
create index on public.entry_credits (student_id, requirement_id) where active;

create table public.checklist_ticks (
  student_id uuid default auth.uid() references public.profiles on delete cascade,
  requirement_id text references public.requirements,
  item text,
  primary key (student_id, requirement_id, item)
);
