create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  account_state text not null default 'invited'
    check (account_state in ('invited', 'active', 'suspended')),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role text not null check (role in ('Admin', 'Teacher', 'Student', 'Parent')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.user_roles enable row level security;
alter table public.user_roles force row level security;

revoke all on table public.profiles, public.user_roles from anon, authenticated;
grant select on table public.profiles, public.user_roles to authenticated;

create function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as roles
    join public.profiles as profiles on profiles.id = roles.user_id
    where roles.user_id = (select auth.uid())
      and roles.role = 'Admin'
      and profiles.account_state = 'active'
  );
$$;

revoke all on function private.is_active_admin() from public, anon;
grant execute on function private.is_active_admin() to authenticated;

create policy profiles_read_self_or_active_admin
on public.profiles
for select
to authenticated
using (id = (select auth.uid()) or (select private.is_active_admin()));

create policy user_roles_read_self_or_active_admin
on public.user_roles
for select
to authenticated
using (user_id = (select auth.uid()) or (select private.is_active_admin()));

create function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, account_state)
  values (new.id, 'invited')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function private.handle_new_auth_user();

create function public.bootstrap_first_admin(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  is_confirmed boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(619031, 1);

  select users.email_confirmed_at is not null
  into is_confirmed
  from auth.users as users
  where users.id = p_user_id;

  if is_confirmed is distinct from true then
    raise exception 'The Auth user must exist and have a confirmed email.';
  end if;

  if exists (
    select 1 from public.user_roles where role = 'Admin'
  ) then
    raise exception 'The first Admin has already been bootstrapped.';
  end if;

  if exists (
    select 1 from public.user_roles where user_id = p_user_id
  ) then
    raise exception 'The Auth user already has a role.';
  end if;

  update public.profiles
  set account_state = 'active'
  where id = p_user_id and account_state = 'invited';

  if not found then
    raise exception 'The Auth user must have an invited profile.';
  end if;

  insert into public.user_roles (user_id, role)
  values (p_user_id, 'Admin');
end;
$$;

revoke all on function public.bootstrap_first_admin(uuid)
from public, anon, authenticated, service_role;
