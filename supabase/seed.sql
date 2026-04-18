-- Seed data for local dev. Run via `supabase db reset` after migrations.
--
-- Creates one test auth user, one device, and a geofence around a 100m
-- radius at (59.3293, 18.0686) so you can walk into/out of it in the simulator.

insert into auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, instance_id, aud, role)
values (
    '00000000-0000-0000-0000-000000000001',
    'dev@cat-gps.local',
    crypt('devpassword', gen_salt('bf')),
    now(), now(), now(),
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated'
)
on conflict (id) do nothing;

insert into public.profiles (user_id) values ('00000000-0000-0000-0000-000000000001')
on conflict (user_id) do nothing;

-- Device secret for bench testing: "devsecret". sha256 hex below.
insert into public.devices (id, owner_id, name, api_key_hash)
values (
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000001',
    'Whiskers',
    encode(digest('devsecret', 'sha256'), 'hex')
)
on conflict (id) do nothing;

insert into public.geofences (device_id, name, kind, geom)
values (
    '11111111-1111-1111-1111-111111111111',
    'Home yard',
    'safe',
    st_buffer(st_setsrid(st_makepoint(18.0686, 59.3293), 4326)::geography, 100)::geography
)
on conflict do nothing;
