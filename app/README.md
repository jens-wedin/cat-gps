# app

Expo (React Native) mobile client. Uses `expo-router` for file-based routing,
`react-native-maps` for the live view, Supabase for auth + data + realtime.

## Setup

```
cd app
npm install
```

Edit `app.json` and replace the placeholder values in `extra`:

```json
"extra": {
  "supabaseUrl": "https://<your-ref>.supabase.co",
  "supabaseAnonKey": "<anon key>"
}
```

## Run

```
npx expo start          # then scan the QR with Expo Go, or press i / a
```

## Screens

| Route                         | File                                | What it does |
| --- | --- | --- |
| `/`                           | `app/index.tsx`                     | Device list (redirects to `/auth` if signed out) |
| `/auth`                       | `app/auth.tsx`                      | Email magic-link sign-in |
| `/device/[id]`                | `app/device/[id].tsx`               | Live map + trail polyline, realtime subscription |
| `/device/[id]/geofences`      | `app/device/[id]/geofences.tsx`     | Tap-to-draw polygon fence editor |
| `/device/[id]/settings`       | `app/device/[id]/settings.tsx`      | Rename, change interval, delete |
| `/add`                        | `app/add.tsx`                       | Create device, reveal one-time secret |

## Realtime flow

`useDeviceFixes` subscribes to `postgres_changes` on `location_fixes` filtered
by `device_id`. On insert it re-fetches the latest row via the `get_latest_fix`
RPC (keeps lat/lon client-side without WKB parsing) and appends it.
