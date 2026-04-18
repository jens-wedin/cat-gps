-- cat-gps: initial schema
-- Uses PostGIS for location + geofences.

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- One device == one collar. Owner is a supabase.auth user.
create table public.devices (
    id            uuid primary key default gen_random_uuid(),
    owner_id     uuid not null references auth.users(id) on delete cascade,
    name         text not null,
    api_key_hash text not null,                 -- sha256 hex of the device's shared secret
    interval_s   integer not null default 300,  -- preferred ingest interval hint
    created_at   timestamptz not null default now()
);
create index devices_owner_idx on public.devices(owner_id);

-- Every accepted GPS fix.
create table public.location_fixes (
    id           bigserial primary key,
    device_id    uuid not null references public.devices(id) on delete cascade,
    recorded_at  timestamptz not null,
    received_at  timestamptz not null default now(),
    geom         geography(Point, 4326) not null,
    hdop         real,
    battery_mv   integer,
    rssi_dbm     integer
);
create index location_fixes_device_time_idx
    on public.location_fixes (device_id, recorded_at desc);
create index location_fixes_geom_idx
    on public.location_fixes using gist (geom);

-- Geofences drawn by the user in the mobile app.
create table public.geofences (
    id         uuid primary key default gen_random_uuid(),
    device_id  uuid not null references public.devices(id) on delete cascade,
    name       text not null,
    kind       text not null default 'safe' check (kind in ('safe', 'danger')),
    geom       geography(Polygon, 4326) not null,
    active     boolean not null default true,
    created_at timestamptz not null default now()
);
create index geofences_device_idx on public.geofences(device_id);

-- Enter/exit transitions computed on ingest.
create table public.geofence_events (
    id          bigserial primary key,
    fence_id    uuid references public.geofences(id) on delete cascade,
    device_id   uuid not null references public.devices(id) on delete cascade,
    fix_id      bigint references public.location_fixes(id) on delete cascade,
    kind        text not null check (kind in ('enter', 'exit')),
    occurred_at timestamptz not null default now()
);
create index geofence_events_device_time_idx
    on public.geofence_events (device_id, occurred_at desc);

-- Per-user profile row keyed on auth.users.id. Holds the Expo push token so
-- the notify-geofence function can send a push when a cat leaves a safe zone.
create table public.profiles (
    user_id        uuid primary key references auth.users(id) on delete cascade,
    expo_push_token text,
    updated_at     timestamptz not null default now()
);
