-- Helper RPCs the mobile app uses to get lat/lon out of PostGIS geography
-- without dragging WKB to the client.

create or replace function public.get_fixes(device uuid, since timestamptz)
returns table (
    id          bigint,
    ts          timestamptz,
    lat         double precision,
    lon         double precision
)
language sql
stable
security invoker
as $$
    select id, recorded_at, st_y(geom::geometry), st_x(geom::geometry)
    from public.location_fixes
    where device_id = device and recorded_at >= since
    order by recorded_at asc
$$;

create or replace function public.get_latest_fix(device uuid)
returns table (
    id          bigint,
    ts          timestamptz,
    lat         double precision,
    lon         double precision
)
language sql
stable
security invoker
as $$
    select id, recorded_at, st_y(geom::geometry), st_x(geom::geometry)
    from public.location_fixes
    where device_id = device
    order by recorded_at desc
    limit 1
$$;
