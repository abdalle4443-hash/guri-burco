-- ============================================================================
--  GURI — Supabase PostgreSQL schema
--  Run supabase/setup.sql in the Supabase SQL Editor (Dashboard → SQL → New
--  query): it is this schema plus the Burco city row, in one go. RLS is
--  included here; no separate policy file is needed. There is NO seed data:
--  production starts empty and real agents post real listings.
--
--  Business rules enforced in the database (not only in the UI):
--    * Only administrators can approve/reject listings and verify agents.
--    * Users cannot give themselves the admin / agent role or the verified badge.
--    * Only approved listings are publicly visible. Rented/sold listings vanish
--      from public views immediately (availability_status <> 'available').
--    * Agents can create and edit only their own listings.
--    * Editing an approved listing sends it back to "pending" for review.
--    * Agents see appointments only for their own listings.
--    * Only administrators change appointment status.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Enum types
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('user', 'agent', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.listing_type as enum ('rent', 'sale');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.listing_category as enum ('house', 'apartment', 'land', 'hotel', 'room');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.moderation_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.availability_status as enum ('available', 'rented', 'sold');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.appointment_status as enum ('pending', 'approved', 'rejected', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

-- Cities. GURI launches with Burco only. Add future cities as new rows and set
-- is_active = true when they are ready. Listings reference a city.
create table if not exists public.cities (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  region       text not null,
  country_code char(2) not null default 'SO',
  center_lat   numeric(9,6) not null,
  center_lng   numeric(9,6) not null,
  is_active    boolean not null default false,
  created_at   timestamptz not null default now()
);

-- User profiles. One row per auth user, created automatically by a trigger.
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text,
  full_name       text not null default '' check (char_length(full_name) <= 80),
  phone           text check (phone is null or phone ~ '^\+?[0-9 ]{6,20}$'),
  whatsapp        text check (whatsapp is null or whatsapp ~ '^\+?[0-9]{7,15}$'),
  avatar_url      text,
  role            public.user_role not null default 'user',
  agent_requested boolean not null default false,  -- user asked to become an agent
  is_verified     boolean not null default false,  -- set ONLY by administrators
  is_suspended    boolean not null default false,  -- set ONLY by administrators
  rating          numeric(2,1) check (rating is null or (rating >= 0 and rating <= 5)),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);

-- Listings (guryaha). Every listing belongs to a real agent account.
create table if not exists public.listings (
  id                  uuid primary key default gen_random_uuid(),
  city_id             uuid not null references public.cities(id),
  agent_id            uuid not null references public.profiles(id) on delete cascade,
  contact_name        text,                      -- snapshot of agent name at insert
  contact_whatsapp    text,                      -- snapshot of agent WhatsApp at insert
  title               text not null check (char_length(title) between 5 and 120),
  description         text not null default '' check (char_length(description) <= 4000),
  listing_type        public.listing_type not null,
  category            public.listing_category not null,
  price_usd           integer not null check (price_usd > 0 and price_usd <= 100000000),
  neighborhood        text not null check (char_length(neighborhood) between 2 and 80),
  latitude            numeric(9,6) not null check (latitude between -90 and 90),
  longitude           numeric(9,6) not null check (longitude between -180 and 180),
  bedrooms            smallint not null default 0 check (bedrooms between 0 and 50),
  bathrooms           smallint not null default 0 check (bathrooms between 0 and 50),
  size_m2             integer not null default 0 check (size_m2 between 0 and 1000000),
  parking_info        text not null default '' check (char_length(parking_info) <= 120),
  amenities           text[] not null default '{}',
  moderation_status   public.moderation_status not null default 'pending',
  availability_status public.availability_status not null default 'available',
  is_verified_listing boolean not null default false,  -- "La xaqiijiyay", set by admin
  review_note         text check (review_note is null or char_length(review_note) <= 500),
  reviewed_by         uuid references public.profiles(id) on delete set null,
  reviewed_at         timestamptz,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint listings_amenities_valid check (
    amenities <@ array['biyo','koronto','internet','baarkin','darbi','qalabaysan','qalab_jikada','hawo']::text[]
  ),
  constraint listings_verified_needs_approval check (
    not is_verified_listing or moderation_status = 'approved'
  )
);
create index if not exists listings_public_idx on public.listings (moderation_status, availability_status, listing_type, category);
create index if not exists listings_agent_idx on public.listings (agent_id);
create index if not exists listings_city_idx on public.listings (city_id);
create index if not exists listings_price_idx on public.listings (price_usd);
create index if not exists listings_created_idx on public.listings (created_at desc);

-- Listing photos. Uploaded to Supabase Storage (storage_path); url is kept for
-- externally hosted images an admin may add by SQL.
create table if not exists public.listing_photos (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references public.listings(id) on delete cascade,
  storage_path text,
  url          text,
  sort_order   integer not null default 0 check (sort_order >= 0),
  created_at   timestamptz not null default now(),
  constraint listing_photos_source check (storage_path is not null or url is not null)
);
create index if not exists listing_photos_listing_idx on public.listing_photos (listing_id, sort_order);

-- Appointments (ballamaha). Customers may be guests (customer_id null).
create table if not exists public.appointments (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references public.listings(id) on delete cascade,
  customer_id    uuid references public.profiles(id) on delete set null,
  full_name      text not null check (char_length(full_name) between 2 and 80),
  phone          text not null check (phone ~ '^\+?[0-9 ]{6,20}$'),
  requested_date date not null,
  requested_time time not null,
  message        text check (message is null or char_length(message) <= 500),
  status         public.appointment_status not null default 'pending',
  admin_note     text check (admin_note is null or char_length(admin_note) <= 500),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists appointments_listing_idx on public.appointments (listing_id);
create index if not exists appointments_customer_idx on public.appointments (customer_id);
create index if not exists appointments_status_idx on public.appointments (status, requested_date);

-- Reports (warbixinno) about listings.
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason      text not null check (char_length(reason) between 3 and 120),
  details     text check (details is null or char_length(details) <= 1000),
  status      public.report_status not null default 'open',
  admin_note  text check (admin_note is null or char_length(admin_note) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- Favorites for signed-in users (guests use localStorage in the browser).
create table if not exists public.favorites (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- ----------------------------------------------------------------------------
-- 2. Helper functions (SECURITY DEFINER so policies never recurse into RLS)
-- ----------------------------------------------------------------------------

-- True when the request is an administrator (active account).
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and not p.is_suspended
  );
$$;

-- True when the request is an active agent or administrator.
create or replace function public.is_active_agent()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('agent', 'admin') and not p.is_suspended
  );
$$;

-- True when the request is made with the service role key, or from the SQL Editor /
-- migrations (no API role). Anonymous and signed-in API calls never match.
-- NOTE: do not use current_user here: inside SECURITY DEFINER functions it reports
-- the function owner, which would make this check always true.
create or replace function public.is_privileged_context()
returns boolean
language sql stable
as $$
  select case
    when coalesce(current_setting('request.jwt.claims', true), '') <> '' then
      coalesce(current_setting('request.jwt.claims', true)::json ->> 'role', '') = 'service_role'
    else
      coalesce(current_setting('role', true), 'none') not in ('anon', 'authenticated')
  end;
$$;

-- True when a listing is visible to the public (approved, available, active city,
-- and its agent is an active, non-suspended agent/admin).
create or replace function public.listing_is_public(p_listing_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.listings l
    join public.cities c on c.id = l.city_id
    left join public.profiles a on a.id = l.agent_id
    where l.id = p_listing_id
      and l.moderation_status = 'approved'
      and l.availability_status = 'available'
      and c.is_active
      and a.id is not null and not a.is_suspended and a.role in ('agent', 'admin')
  );
$$;

-- Ownership check for listings (agent who owns it, or an admin).
create or replace function public.owns_listing(p_listing_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.listings l
    where l.id = p_listing_id and (l.agent_id = auth.uid() or public.is_admin())
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. Triggers
-- ----------------------------------------------------------------------------

-- 3a. Create a profile whenever someone registers. The role is ALWAYS 'user';
--     "I am an agent" is only stored as a request for an administrator to review.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, agent_requested)
  values (
    new.id,
    new.email,
    left(coalesce(new.raw_user_meta_data->>'full_name', ''), 80),
    nullif(left(coalesce(new.raw_user_meta_data->>'phone', ''), 20), ''),
    coalesce(new.raw_user_meta_data->>'agent_requested', 'false') = 'true'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3b. Protect privileged profile fields from self-service changes.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  -- A verified badge only makes sense for agents and admins.
  if new.role not in ('agent', 'admin') then
    new.is_verified := false;
  end if;
  new.updated_at := now();

  if public.is_privileged_context() or public.is_admin() then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.email is distinct from old.email
     or new.role is distinct from old.role
     or new.is_verified is distinct from old.is_verified
     or new.is_suspended is distinct from old.is_suspended
     or new.rating is distinct from old.rating then
    raise exception 'Xogtan kuma beddeli karto: role, verification, suspension ama rating.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect
  before insert or update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 3c. Listings: moderation rules.
create or replace function public.listings_before_write()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_contact_name text;
  v_contact_whatsapp text;
  v_content_changed boolean;
begin
  if tg_op = 'INSERT' then
    if not (public.is_privileged_context() or public.is_admin()) then
      -- Agents may only create listings for themselves, always starting as pending.
      new.moderation_status := 'pending';
      new.availability_status := 'available';
      new.is_verified_listing := false;
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
      new.published_at := null;
    end if;

    -- Snapshot the agent's public contact details for display and WhatsApp links.
    if new.agent_id is not null then
      select p.full_name, p.whatsapp into v_contact_name, v_contact_whatsapp
      from public.profiles p where p.id = new.agent_id;
      new.contact_name := coalesce(new.contact_name, v_contact_name);
      new.contact_whatsapp := coalesce(new.contact_whatsapp, v_contact_whatsapp);
    end if;

    if new.moderation_status = 'approved' then
      new.published_at := coalesce(new.published_at, now());
    end if;
    return new;
  end if;

  -- UPDATE ----------------------------------------------------------------
  if public.is_privileged_context() or public.is_admin() then
    if new.moderation_status = 'approved' and old.moderation_status is distinct from 'approved' then
      new.published_at := now();
      new.reviewed_at := now();
      new.reviewed_by := auth.uid();
    elsif new.moderation_status = 'rejected' and old.moderation_status is distinct from 'rejected' then
      new.reviewed_at := now();
      new.reviewed_by := auth.uid();
      new.published_at := null;
      new.is_verified_listing := false;
    elsif new.moderation_status = 'pending' then
      new.published_at := null;
      new.is_verified_listing := false;
    end if;
    new.updated_at := now();
    return new;
  end if;

  -- Regular agent: cannot touch moderation or ownership fields.
  if new.agent_id is distinct from old.agent_id
     or new.moderation_status is distinct from old.moderation_status
     or new.is_verified_listing is distinct from old.is_verified_listing
     or new.review_note is distinct from old.review_note
     or new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at
     or new.published_at is distinct from old.published_at then
    -- Moderation fields are only written by the trigger below for agents.
    new.agent_id := old.agent_id;
    new.moderation_status := old.moderation_status;
    new.is_verified_listing := old.is_verified_listing;
    new.review_note := old.review_note;
    new.reviewed_by := old.reviewed_by;
    new.reviewed_at := old.reviewed_at;
    new.published_at := old.published_at;
  end if;

  -- Agents may mark rented/sold/available without re-approval.
  v_content_changed :=
       new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.listing_type is distinct from old.listing_type
    or new.category is distinct from old.category
    or new.price_usd is distinct from old.price_usd
    or new.neighborhood is distinct from old.neighborhood
    or new.latitude is distinct from old.latitude
    or new.longitude is distinct from old.longitude
    or new.bedrooms is distinct from old.bedrooms
    or new.bathrooms is distinct from old.bathrooms
    or new.size_m2 is distinct from old.size_m2
    or new.parking_info is distinct from old.parking_info
    or new.amenities is distinct from old.amenities
    or new.city_id is distinct from old.city_id;

  if v_content_changed and old.moderation_status = 'approved' then
    -- Edited approved listings go back to review and leave the public map.
    new.moderation_status := 'pending';
    new.published_at := null;
    new.is_verified_listing := false;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists listings_before_write on public.listings;
create trigger listings_before_write
  before insert or update on public.listings
  for each row execute function public.listings_before_write();

-- 3d. Appointments: customers can only create requests; admins manage status.
create or replace function public.appointments_before_write()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if public.is_privileged_context() or public.is_admin() then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.admin_note := null;
    new.customer_id := auth.uid();  -- null for guests
    if new.requested_date < (now() at time zone 'Africa/Mogadishu')::date then
      raise exception 'Taariikhda codsigu waa inay noqotaa mustaqbalka.' using errcode = '22023';
    end if;
    return new;
  end if;

  -- Non-admin updates: only allowed fields may change, never the status.
  new.status := old.status;
  new.admin_note := old.admin_note;
  new.listing_id := old.listing_id;
  new.customer_id := old.customer_id;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists appointments_before_write on public.appointments;
create trigger appointments_before_write
  before insert or update on public.appointments
  for each row execute function public.appointments_before_write();

-- 3e. Keep updated_at fresh on cities / reports.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists reports_touch on public.reports;
create trigger reports_touch before update on public.reports
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Public read model (views). Views run with the owner's rights, so they can
--    expose ONLY the safe, public columns — never emails, phone numbers or roles.
-- ----------------------------------------------------------------------------
create or replace view public.agent_public
with (security_invoker = false) as
select
  p.id,
  p.full_name,
  p.avatar_url,
  p.whatsapp,
  p.is_verified,
  p.rating
from public.profiles p
where p.role in ('agent', 'admin')
  and not p.is_suspended;

create or replace view public.public_listings
with (security_invoker = false) as
select
  l.id,
  l.city_id,
  c.slug                              as city_slug,
  c.name                              as city_name,
  l.title,
  l.description,
  l.listing_type,
  l.category,
  l.price_usd,
  l.neighborhood,
  l.latitude,
  l.longitude,
  l.bedrooms,
  l.bathrooms,
  l.size_m2,
  l.parking_info,
  l.amenities,
  l.is_verified_listing,
  l.published_at,
  l.created_at,
  l.agent_id,
  coalesce(a.full_name, l.contact_name)           as agent_name,
  coalesce(a.whatsapp, l.contact_whatsapp)        as agent_whatsapp,
  a.avatar_url                                    as agent_avatar_url,
  coalesce(a.is_verified, false)                  as agent_verified,
  a.rating                                        as agent_rating,
  (
    select coalesce(
      json_agg(json_build_object('id', ph.id, 'url', ph.url, 'storage_path', ph.storage_path)
               order by ph.sort_order, ph.created_at),
      '[]'::json)
    from public.listing_photos ph
    where ph.listing_id = l.id
  )                                               as photos
from public.listings l
join public.cities c on c.id = l.city_id
left join public.agent_public a on a.id = l.agent_id
where l.moderation_status = 'approved'
  and l.availability_status = 'available'
  and c.is_active
  and a.id is not null;

grant select on public.agent_public to anon, authenticated;
grant select on public.public_listings to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.cities          enable row level security;
alter table public.profiles        enable row level security;
alter table public.listings        enable row level security;
alter table public.listing_photos  enable row level security;
alter table public.appointments    enable row level security;
alter table public.reports         enable row level security;
alter table public.favorites       enable row level security;

-- Cities: public read only. Only SQL/service role can change them.
drop policy if exists cities_select_all on public.cities;
create policy cities_select_all on public.cities
  for select to anon, authenticated using (true);

-- Profiles: a user sees and edits only their own row; admins see and manage all.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin on public.profiles
  for select to authenticated using (public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Listings (base table). Anonymous users cannot read it directly; they use the
-- public_listings view above. Agents see their own rows; admins see all.
drop policy if exists listings_select_owner_or_admin on public.listings;
create policy listings_select_owner_or_admin on public.listings
  for select to authenticated
  using (agent_id = auth.uid() or public.is_admin());

drop policy if exists listings_insert_agent on public.listings;
create policy listings_insert_agent on public.listings
  for insert to authenticated
  with check (public.is_active_agent() and agent_id = auth.uid());

drop policy if exists listings_update_owner_or_admin on public.listings;
create policy listings_update_owner_or_admin on public.listings
  for update to authenticated
  using ((public.is_active_agent() and agent_id = auth.uid()) or public.is_admin())
  with check ((public.is_active_agent() and agent_id = auth.uid()) or public.is_admin());

drop policy if exists listings_delete_owner_or_admin on public.listings;
create policy listings_delete_owner_or_admin on public.listings
  for delete to authenticated
  using (
    public.is_admin()
    or (agent_id = auth.uid() and public.is_active_agent() and moderation_status <> 'approved')
  );

-- Listing photos: public read only for public listings; owners/admins manage theirs.
drop policy if exists listing_photos_select on public.listing_photos;
create policy listing_photos_select on public.listing_photos
  for select to anon, authenticated
  using (public.listing_is_public(listing_id) or public.owns_listing(listing_id));

drop policy if exists listing_photos_insert on public.listing_photos;
create policy listing_photos_insert on public.listing_photos
  for insert to authenticated
  with check (
    public.owns_listing(listing_id)
    and (storage_path is null or split_part(storage_path, '/', 1) = auth.uid()::text or public.is_admin())
  );

drop policy if exists listing_photos_update on public.listing_photos;
create policy listing_photos_update on public.listing_photos
  for update to authenticated
  using (public.owns_listing(listing_id)) with check (public.owns_listing(listing_id));

drop policy if exists listing_photos_delete on public.listing_photos;
create policy listing_photos_delete on public.listing_photos
  for delete to authenticated
  using (public.owns_listing(listing_id));

-- Appointments. Anyone may request a viewing for a PUBLIC listing (guests included).
-- Customers see their own requests; agents see requests for their listings;
-- admins see everything. Only admins change the status.
drop policy if exists appointments_insert_public on public.appointments;
create policy appointments_insert_public on public.appointments
  for insert to anon, authenticated
  with check (public.listing_is_public(listing_id));

drop policy if exists appointments_select_scoped on public.appointments;
create policy appointments_select_scoped on public.appointments
  for select to authenticated
  using (
    public.is_admin()
    or customer_id = auth.uid()
    or exists (
      select 1 from public.listings l
      where l.id = appointments.listing_id and l.agent_id = auth.uid()
    )
  );

drop policy if exists appointments_update_admin on public.appointments;
create policy appointments_update_admin on public.appointments
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists appointments_delete_admin on public.appointments;
create policy appointments_delete_admin on public.appointments
  for delete to authenticated
  using (public.is_admin());

-- Reports: any signed-in user can report a public listing; only admins read/resolve.
drop policy if exists reports_insert_user on public.reports;
create policy reports_insert_user on public.reports
  for insert to authenticated
  with check (reporter_id = auth.uid() and public.listing_is_public(listing_id));

drop policy if exists reports_select_admin on public.reports;
create policy reports_select_admin on public.reports
  for select to authenticated using (public.is_admin());

drop policy if exists reports_update_admin on public.reports;
create policy reports_update_admin on public.reports
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Favorites: each user manages only their own saved listings.
drop policy if exists favorites_all_own on public.favorites;
create policy favorites_all_own on public.favorites
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.listing_is_public(listing_id));

-- ----------------------------------------------------------------------------
-- 6. Storage: public bucket for listing photos.
--    Files are stored at  <agent_user_id>/<listing_id>/<file>.
--    Anyone can read (needed to show photos); only the owning active agent
--    (or an admin) can upload or delete.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists listing_photos_storage_read on storage.objects;
create policy listing_photos_storage_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'listing-photos');

drop policy if exists listing_photos_storage_insert on storage.objects;
create policy listing_photos_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (
      (public.is_active_agent() and (storage.foldername(name))[1] = auth.uid()::text)
      or public.is_admin()
    )
  );

drop policy if exists listing_photos_storage_delete on storage.objects;
create policy listing_photos_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ----------------------------------------------------------------------------
-- 7. Grants (RLS still applies on top of these)
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.cities to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select, insert, update, delete on public.listing_photos to authenticated;
grant select on public.listing_photos to anon;
grant select, insert, update, delete on public.appointments to authenticated;
grant insert on public.appointments to anon;
grant select, insert, update, delete on public.reports to authenticated;
grant select, insert, update, delete on public.favorites to authenticated;
-- Note: anon has NO direct select on listings, profiles, appointments, reports.

-- ----------------------------------------------------------------------------
-- 8. Launch city: Burco, Togdheer (the ONLY active city at launch).
--    No listings, agents or photos are seeded: production starts empty and
--    real agents post real listings through the app.
-- ----------------------------------------------------------------------------
insert into public.cities (id, slug, name, region, country_code, center_lat, center_lng, is_active)
values ('c0000000-0000-4000-8000-000000000001', 'burco', 'Burco', 'Togdheer', 'SO', 9.523800, 45.536100, true)
on conflict (id) do update
  set slug = excluded.slug,
      name = excluded.name,
      region = excluded.region,
      country_code = excluded.country_code,
      center_lat = excluded.center_lat,
      center_lng = excluded.center_lng,
      is_active = true;
