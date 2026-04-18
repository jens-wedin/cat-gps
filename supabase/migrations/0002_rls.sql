-- Row-level security: every table is scoped to the owning user.
-- Device writes happen from the ingest edge function using the service role,
-- which bypasses RLS — so we only need policies for the app-side user JWT.

alter table public.devices         enable row level security;
alter table public.location_fixes  enable row level security;
alter table public.geofences       enable row level security;
alter table public.geofence_events enable row level security;
alter table public.profiles        enable row level security;

-- devices: owner only
create policy devices_owner_all on public.devices
    for all using (owner_id = auth.uid())
    with check (owner_id = auth.uid());

-- location_fixes: readable if you own the device; no user writes (only service role)
create policy location_fixes_owner_select on public.location_fixes
    for select using (
        exists (
            select 1 from public.devices d
            where d.id = location_fixes.device_id
              and d.owner_id = auth.uid()
        )
    );

-- geofences: owner can CRUD their device's fences
create policy geofences_owner_all on public.geofences
    for all using (
        exists (
            select 1 from public.devices d
            where d.id = geofences.device_id
              and d.owner_id = auth.uid()
        )
    )
    with check (
        exists (
            select 1 from public.devices d
            where d.id = geofences.device_id
              and d.owner_id = auth.uid()
        )
    );

-- geofence_events: readable by device owner
create policy geofence_events_owner_select on public.geofence_events
    for select using (
        exists (
            select 1 from public.devices d
            where d.id = geofence_events.device_id
              and d.owner_id = auth.uid()
        )
    );

-- profiles: each user can read/write their own row
create policy profiles_self_all on public.profiles
    for all using (user_id = auth.uid())
    with check (user_id = auth.uid());
