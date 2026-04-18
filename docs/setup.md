# End-to-end setup

This walks through bringing up the full stack from zero to "cat on the map".

## 1. Backend

```
cd supabase
supabase start
supabase db reset        # applies migrations + seed.sql
supabase functions serve # ingest + notify-geofence, hot-reload
```

Verify ingest works:

```
curl -X POST http://localhost:54321/functions/v1/ingest \
  -H 'x-device-id: 11111111-1111-1111-1111-111111111111' \
  -H 'x-signature: devsecret' \
  -H 'content-type: application/json' \
  -d '{"ts":"2026-04-18T10:30:00Z","lat":59.3290,"lon":18.0680}'
# → {"ok":true,"interval_s":300}
```

Open Studio (http://localhost:54323) → `location_fixes` should have a row.

## 2. Mobile app

Paste your local or hosted Supabase URL + anon key into `app/app.json` under `extra`.

```
cd app
npm install
npx expo start
```

Sign in with any email (confirmations disabled in local `config.toml`), then
browse to the seeded "Whiskers" device. You should see the seeded fix on the map.

## 3. Firmware (bench)

```
cd firmware
pio run -t upload
pio device monitor -b 115200
```

First boot enters the provisioning REPL. Paste:

```
set device_id 11111111-1111-1111-1111-111111111111
set api_key  devsecret
set url      http://<your-lan-ip>:54321/functions/v1/ingest
set apn      hologram
set interval 60
save
quit
```

(Against a local Supabase, use your LAN IP — the collar is not on localhost.)

## 4. End-to-end live test

1. Power the collar with a charged LiPo.
2. Take it outside, within cellular coverage.
3. Watch `app/device/[id]` — the marker should update roughly every `interval` seconds.
4. Walk out of the seeded "Home yard" fence → expect a push notification.

## Deploying to production

```
# backend
cd supabase
supabase link --project-ref <ref>
supabase db push
supabase functions deploy ingest
supabase functions deploy notify-geofence

# add a database webhook on public.geofence_events (INSERT)
# pointing to the notify-geofence function URL

# app
cd ../app
eas build --profile preview --platform android  # or ios
```
