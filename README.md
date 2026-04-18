# cat-gps

DIY cellular GPS tracker for a cat. Collar-mounted device posts location over
LTE-M; a mobile app shows live position, trail history, and geofence alerts.

## Monorepo layout

| Path | What lives here |
| --- | --- |
| `firmware/` | ESP32-S3 firmware (PlatformIO + ESP-IDF) |
| `hardware/` | BOM, wiring diagrams, enclosure notes |
| `supabase/` | Postgres/PostGIS migrations + edge functions |
| `app/` | Expo (React Native) mobile app |
| `docs/` | Protocol spec, setup guide, field-test notes |

## Architecture

```
[collar device]  --HTTPS/HMAC-->  [Supabase edge fn: ingest]  -->  [Postgres + PostGIS]
                                                                        |
                                                                        v
                                                              [Realtime / push notify]
                                                                        |
                                                                        v
                                                                 [Expo mobile app]
```

## Quickstart per subproject

- Firmware: `cd firmware && pio run -t upload && pio device monitor`
- Backend:  `cd supabase && supabase start && supabase db reset`
- App:      `cd app && npm install && npx expo start`

See each subdirectory's README for details.

## Hardware target (v1)

LilyGO T-SIM7080G-S3 (ESP32-S3 + SIM7080G LTE-M/NB-IoT + GNSS), 500 mAh LiPo,
3D-printed enclosure on a breakaway cat collar. See `hardware/BOM.md`.

## Status

v1 scaffold — see the plan at `/root/.claude/plans/can-you-plan-a-splendid-lamport.md`.
