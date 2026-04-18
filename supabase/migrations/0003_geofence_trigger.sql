-- Evaluate geofence enter/exit on each new location fix, and NOTIFY so the
-- notify-geofence edge function can push an alert to the owner's phone.

create or replace function public.evaluate_geofences()
returns trigger
language plpgsql
as $$
declare
    f record;
    was_inside boolean;
    is_inside  boolean;
    last_fix   public.location_fixes;
    evt_kind   text;
    evt_id     bigint;
begin
    -- Most recent fix BEFORE the one we just inserted, for state comparison.
    select * into last_fix
    from public.location_fixes
    where device_id = new.device_id
      and id < new.id
    order by id desc
    limit 1;

    for f in
        select id, geom from public.geofences
        where device_id = new.device_id and active = true
    loop
        is_inside  := st_covers(f.geom, new.geom);
        was_inside := last_fix.id is not null and st_covers(f.geom, last_fix.geom);

        if is_inside and not was_inside then
            evt_kind := 'enter';
        elsif was_inside and not is_inside then
            evt_kind := 'exit';
        else
            continue;
        end if;

        insert into public.geofence_events (fence_id, device_id, fix_id, kind)
        values (f.id, new.device_id, new.id, evt_kind)
        returning id into evt_id;

        perform pg_notify(
            'geofence',
            json_build_object(
                'event_id',  evt_id,
                'device_id', new.device_id,
                'fence_id',  f.id,
                'kind',      evt_kind
            )::text
        );
    end loop;

    return new;
end;
$$;

drop trigger if exists trg_evaluate_geofences on public.location_fixes;
create trigger trg_evaluate_geofences
after insert on public.location_fixes
for each row execute function public.evaluate_geofences();
