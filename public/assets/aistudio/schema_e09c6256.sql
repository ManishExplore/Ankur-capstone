-- Ankur baseline schema for Supabase (Postgres 15+).
-- Create the project in the South Asia (Mumbai, ap-south-1) region.
-- Run this whole file once in the SQL editor, then run seed.sql.

-- ---------- Tables ----------
create table if not exists public.schools (
  id          text primary key,
  name        text not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.memberships (
  user_id    uuid not null references auth.users(id) on delete cascade,
  school_id  text not null references public.schools(id) on delete cascade,
  role       text not null check (role in ('super','admin','principal','class_teacher','subject_teacher','parent','device','demo')),
  child_id   text,                         -- parents only: the student they may see
  created_at timestamptz not null default now(),
  primary key (user_id, school_id)
);

create table if not exists public.observations (
  school_id  text not null references public.schools(id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  seq        bigint not null,
  student_id text generated always as (data->>'sid') stored,
  context    text generated always as (data->>'ctx') stored,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (school_id, id)
);
create index if not exists observations_order on public.observations (school_id, seq);
create index if not exists observations_student on public.observations (school_id, student_id);

create table if not exists public.picks (
  school_id  text not null references public.schools(id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  seq        bigint not null,
  student_id text generated always as (data->>'sid') stored,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (school_id, id)
);
create index if not exists picks_order on public.picks (school_id, seq);

create table if not exists public.audit_log (
  school_id  text not null references public.schools(id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  seq        bigint not null,
  actor      uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (school_id, id)
);
create index if not exists audit_order on public.audit_log (school_id, seq desc);

create table if not exists public.school_state (
  school_id  text primary key references public.schools(id) on delete cascade,
  state      jsonb not null default '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

-- ---------- Helpers (bypass RLS safely, no recursion) ----------
create or replace function public.my_role(p_school text) returns text
language sql stable security definer set search_path = public as $$
  select role from public.memberships where user_id = auth.uid() and school_id = p_school
$$;
create or replace function public.my_child(p_school text) returns text
language sql stable security definer set search_path = public as $$
  select child_id from public.memberships where user_id = auth.uid() and school_id = p_school
$$;
revoke all on function public.my_role(text), public.my_child(text) from public;
grant execute on function public.my_role(text), public.my_child(text) to authenticated;

-- ---------- Row-level security ----------
alter table public.schools      enable row level security;
alter table public.memberships  enable row level security;
alter table public.observations enable row level security;
alter table public.picks        enable row level security;
alter table public.audit_log    enable row level security;
alter table public.school_state enable row level security;

create policy schools_read on public.schools for select to authenticated
  using (public.my_role(id) is not null);

create policy members_read on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.my_role(school_id) in ('super','admin','principal','demo'));
create policy members_admin_write on public.memberships for all to authenticated
  using (public.my_role(school_id) in ('super','admin'))
  with check (public.my_role(school_id) in ('super','admin'));

-- Observations: staff see the school; parents see only their own child.
create policy obs_read on public.observations for select to authenticated
  using (public.my_role(school_id) is not null
         and (public.my_role(school_id) <> 'parent' or data->>'sid' = public.my_child(school_id)));
create policy obs_insert on public.observations for insert to authenticated
  with check (public.my_role(school_id) in ('admin','principal','class_teacher','subject_teacher','device','demo')
              or (public.my_role(school_id) = 'parent'
                  and data->>'sid' = public.my_child(school_id) and data->>'ctx' = 'home'));
create policy obs_update on public.observations for update to authenticated
  using (public.my_role(school_id) in ('admin','class_teacher','subject_teacher','demo')
         or (public.my_role(school_id) = 'parent' and data->>'sid' = public.my_child(school_id) and data->>'ctx' = 'home'))
  with check (public.my_role(school_id) in ('admin','class_teacher','subject_teacher','demo')
         or (public.my_role(school_id) = 'parent' and data->>'sid' = public.my_child(school_id) and data->>'ctx' = 'home'));
create policy obs_delete on public.observations for delete to authenticated
  using (public.my_role(school_id) in ('admin','demo'));

create policy picks_read on public.picks for select to authenticated
  using (public.my_role(school_id) is not null
         and (public.my_role(school_id) <> 'parent' or data->>'sid' = public.my_child(school_id)));
create policy picks_write on public.picks for insert to authenticated
  with check (public.my_role(school_id) in ('admin','class_teacher','subject_teacher','device','demo'));
create policy picks_update on public.picks for update to authenticated
  using (public.my_role(school_id) in ('admin','class_teacher','subject_teacher','device','demo'))
  with check (public.my_role(school_id) in ('admin','class_teacher','subject_teacher','device','demo'));

-- Audit log: insert-only and readable by leadership. No update or delete policy exists.
create policy audit_read on public.audit_log for select to authenticated
  using (public.my_role(school_id) in ('super','admin','principal','demo'));
create policy audit_insert on public.audit_log for insert to authenticated
  with check (public.my_role(school_id) is not null and actor = auth.uid());
revoke update, delete on public.audit_log from authenticated, anon;

-- School state: readable by members; written only through merge_school_state().
create policy state_read on public.school_state for select to authenticated
  using (public.my_role(school_id) is not null);

create or replace function public.merge_school_state(p_school text, p_patch jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  r text := public.my_role(p_school);
  k text;
  parent_keys text[] := array['cf','cph','pn','plang','parentDone','signup'];
  device_keys text[] := array['joined','sessLog','sessObs','mdone','noticed'];
begin
  if r is null then raise exception 'not a member of this school' using errcode = '42501'; end if;
  if r = 'parent' then
    for k in select jsonb_object_keys(p_patch) loop
      if not k = any(parent_keys) then raise exception 'parents cannot change %', k using errcode = '42501'; end if;
    end loop;
  elsif r = 'device' then
    for k in select jsonb_object_keys(p_patch) loop
      if not k = any(device_keys) then raise exception 'devices cannot change %', k using errcode = '42501'; end if;
    end loop;
  end if;
  insert into public.school_state (school_id, state, updated_by)
    values (p_school, p_patch, auth.uid())
  on conflict (school_id) do update
    set state = public.school_state.state || excluded.state,
        updated_by = auth.uid(), updated_at = now();
end $$;
revoke all on function public.merge_school_state(text, jsonb) from public;
grant execute on function public.merge_school_state(text, jsonb) to authenticated;

-- ---------- Realtime (respects the policies above) ----------
alter publication supabase_realtime add table public.observations, public.picks, public.audit_log, public.school_state;
