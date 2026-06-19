-- Multi-role account support for Vetarent.
-- This migration assumes the profiles table exists and is empty.
-- It replaces single-value profile role/provider columns with array columns.

alter table public.profiles
  drop column if exists role,
  drop column if exists provider,
  add column if not exists roles text[] not null default '{}',
  add column if not exists providers text[] not null default '{}';

alter table public.profiles
  drop constraint if exists profiles_roles_check,
  add constraint profiles_roles_check
    check (
      roles <@ array['tenant', 'landlord', 'admin']::text[]
      and array_length(roles, 1) >= 1
    ),
  drop constraint if exists profiles_providers_check,
  add constraint profiles_providers_check
    check (
      providers <@ array['Direct', 'Google', 'Apple']::text[]
      and array_length(providers, 1) >= 1
    );

create table if not exists public.landlord_profiles (
  profile_id uuid primary key references public.profiles (id) on update cascade on delete cascade,
  verification_status text not null default 'not_started',
  verified_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint landlord_profiles_verification_status_check
    check (verification_status in ('not_started', 'pending', 'needs_correction', 'verified', 'rejected'))
);

create table if not exists public.tenant_profiles (
  profile_id uuid primary key references public.profiles (id) on update cascade on delete cascade,
  verification_status text not null default 'not_started',
  verified_at timestamp with time zone null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint tenant_profiles_verification_status_check
    check (verification_status in ('not_started', 'pending', 'needs_correction', 'verified', 'rejected'))
);

create table if not exists public.admin_profiles (
  profile_id uuid primary key references public.profiles (id) on update cascade on delete cascade,
  permissions text[] not null default array['all']::text[],
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

insert into public.landlord_profiles (profile_id)
select id
from public.profiles
where 'landlord' = any(roles)
on conflict (profile_id) do nothing;

insert into public.tenant_profiles (profile_id)
select id
from public.profiles
where 'tenant' = any(roles)
on conflict (profile_id) do nothing;

insert into public.admin_profiles (profile_id)
select id
from public.profiles
where 'admin' = any(roles)
on conflict (profile_id) do nothing;
