# supabase

Postgres + PostGIS schema, row-level security, ingest/notify edge functions.

## Local dev

Install the [Supabase CLI](https://supabase.com/docs/guides/cli).

```
cd supabase
supabase start           # spins up postgres, storage, auth, studio on 54321-54323
supabase db reset        # applies migrations + seed.sql
supabase functions serve # hot-reload the edge functions locally
```

Studio: http://localhost:54323
API:    http://localhost:54321

## Deploy

```
supabase link --project-ref <your-ref>
supabase db push
supabase functions deploy ingest
supabase functions deploy notify-geofence
```

Then in Supabase dashboard, create a **Database Webhook** on
`public.geofence_events` INSERT → HTTP POST to the `notify-geofence` function URL.

## Testing ingest locally

```
curl -X POST http://localhost:54321/functions/v1/ingest \
  -H 'x-device-id: 11111111-1111-1111-1111-111111111111' \
  -H 'x-signature: devsecret' \
  -H 'content-type: application/json' \
  -d '{"ts":"2026-04-18T10:30:00Z","lat":59.3290,"lon":18.0680,"hdop":1.2,"batt_mv":4010,"rssi":-78}'
```

Expect `{"ok":true,"interval_s":300}` and a new row in `location_fixes`.

## Security note on auth

The v1 signature scheme (`sha256(sig)` compared to `api_key_hash`) is a
simple proof-of-secret placeholder over HTTPS. Before shipping broadly,
upgrade to per-device ECDSA: device signs `body || timestamp` with its
private key, server verifies against the stored public key. Also add
replay protection (reject timestamps > 5 min old).
