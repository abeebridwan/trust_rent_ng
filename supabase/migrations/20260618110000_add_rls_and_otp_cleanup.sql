-- RLS policies for profiles / role tables, plus OTP cleanup.
-- Run after 20260618103000_add_multi_role_profiles.sql.

create extension if not exists pg_cron;

create table if not exists public.otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code text not null,
  expires_at timestamp with time zone not null,
  used boolean not null default false,
  created_at timestamp with time zone not null default now()
);

create index if not exists otps_email_idx on public.otps (email);
create index if not exists otps_expires_at_idx on public.otps (expires_at);
create unique index if not exists otps_one_unused_per_email_idx
  on public.otps (email)
  where used = false;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and 'admin' = any(roles)
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists landlord_profiles_touch_updated_at on public.landlord_profiles;
create trigger landlord_profiles_touch_updated_at
before update on public.landlord_profiles
for each row execute function public.touch_updated_at();

drop trigger if exists tenant_profiles_touch_updated_at on public.tenant_profiles;
create trigger tenant_profiles_touch_updated_at
before update on public.tenant_profiles
for each row execute function public.touch_updated_at();

drop trigger if exists admin_profiles_touch_updated_at on public.admin_profiles;
create trigger admin_profiles_touch_updated_at
before update on public.admin_profiles
for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.landlord_profiles enable row level security;
alter table public.tenant_profiles enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.otps enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
on public.profiles
for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
on public.profiles
for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

drop policy if exists "landlord_profiles_select_own_or_admin" on public.landlord_profiles;
create policy "landlord_profiles_select_own_or_admin"
on public.landlord_profiles
for select
to authenticated
using (profile_id = auth.uid() or public.is_admin());

drop policy if exists "landlord_profiles_update_own_or_admin" on public.landlord_profiles;
create policy "landlord_profiles_update_own_or_admin"
on public.landlord_profiles
for update
to authenticated
using (profile_id = auth.uid() or public.is_admin())
with check (profile_id = auth.uid() or public.is_admin());

drop policy if exists "landlord_profiles_insert_own_or_admin" on public.landlord_profiles;
create policy "landlord_profiles_insert_own_or_admin"
on public.landlord_profiles
for insert
to authenticated
with check (profile_id = auth.uid() or public.is_admin());

drop policy if exists "tenant_profiles_select_own_or_admin" on public.tenant_profiles;
create policy "tenant_profiles_select_own_or_admin"
on public.tenant_profiles
for select
to authenticated
using (profile_id = auth.uid() or public.is_admin());

drop policy if exists "tenant_profiles_update_own_or_admin" on public.tenant_profiles;
create policy "tenant_profiles_update_own_or_admin"
on public.tenant_profiles
for update
to authenticated
using (profile_id = auth.uid() or public.is_admin())
with check (profile_id = auth.uid() or public.is_admin());

drop policy if exists "tenant_profiles_insert_own_or_admin" on public.tenant_profiles;
create policy "tenant_profiles_insert_own_or_admin"
on public.tenant_profiles
for insert
to authenticated
with check (profile_id = auth.uid() or public.is_admin());

drop policy if exists "admin_profiles_select_admin" on public.admin_profiles;
create policy "admin_profiles_select_admin"
on public.admin_profiles
for select
to authenticated
using (profile_id = auth.uid() or public.is_admin());

drop policy if exists "admin_profiles_update_admin" on public.admin_profiles;
create policy "admin_profiles_update_admin"
on public.admin_profiles
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admin_profiles_insert_admin" on public.admin_profiles;
create policy "admin_profiles_insert_admin"
on public.admin_profiles
for insert
to authenticated
with check (public.is_admin());

-- No public/authenticated OTP policies on purpose.
-- OTPs are created, checked, and deleted only through server routes using the
-- Supabase service role client, which bypasses RLS.

select cron.unschedule('delete-expired-otps')
where exists (
  select 1 from cron.job where jobname = 'delete-expired-otps'
);

select cron.schedule(
  'delete-expired-otps',
  '*/5 * * * *',
  $$
    delete from public.otps
    where expires_at <= now()
       or created_at <= now() - interval '5 minutes';
  $$
);
