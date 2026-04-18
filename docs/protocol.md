# Ingest protocol

How the collar talks to the backend.

## Endpoint

```
POST https://<project>.supabase.co/functions/v1/ingest
Content-Type: application/json
X-Device-Id: <uuid>
X-Signature: <secret or signature, see below>
```

## Request body

```json
{
  "ts":       "2026-04-18T10:30:12Z",
  "lat":      59.329300,
  "lon":      18.068600,
  "hdop":     1.2,
  "batt_mv":  4010,
  "rssi":     -78
}
```

Fields:

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `ts` | ISO-8601 UTC | yes | Time the GNSS fix was taken, not the time of transmit |
| `lat`, `lon` | number | yes | WGS-84 decimal degrees |
| `hdop` | number | no | Horizontal dilution of precision from GNSS |
| `batt_mv` | int | no | Battery voltage in millivolts |
| `rssi` | int | no | Cellular RSSI in dBm |

## Response

```json
{ "ok": true, "interval_s": 300 }
```

The device should use `interval_s` as the next deep-sleep duration, so the
owner can tune the tracking cadence from the mobile app without reflashing.

## Auth — v1 (placeholder)

- Device stores a 32-byte shared secret `S` in NVS during pairing.
- Backend stores only `sha256(S)` as `devices.api_key_hash`.
- On each request, the device sends `S` itself in `X-Signature` over HTTPS.
- The backend hashes the header and compares to the stored hash with a
  timing-safe compare.

This is intentionally simple for bench bring-up. It relies entirely on TLS
for in-flight confidentiality and offers no replay protection.

## Auth — v2 (target)

- Device generates an ECDSA P-256 keypair on first boot. Private key stays
  on device; public key uploaded during pairing.
- Each request carries `X-Signature: base64( ECDSA(body || "\n" || ts_header) )`
  and `X-Timestamp: <unix>`.
- Backend rejects requests with `|now - ts| > 300 s` and verifies the
  signature against the stored public key.

## Error codes

| HTTP | Meaning |
| --- | --- |
| 200 | Accepted, row inserted |
| 400 | Malformed JSON or out-of-range lat/lon |
| 401 | Missing headers or bad signature |
| 405 | Non-POST method |
| 500 | Database insert failed |

On any non-2xx response, the firmware should keep the sample in its NVS
offline queue (v1.1) and retry on the next wake with exponential backoff.

## Example with curl (against local dev seed)

```
curl -X POST http://localhost:54321/functions/v1/ingest \
  -H 'x-device-id: 11111111-1111-1111-1111-111111111111' \
  -H 'x-signature: devsecret' \
  -H 'content-type: application/json' \
  -d '{"ts":"2026-04-18T10:30:00Z","lat":59.3290,"lon":18.0680,"hdop":1.2,"batt_mv":4010,"rssi":-78}'
```
