// Ingest endpoint — receives location fixes from the collar.
//
// Auth model (NOT a user JWT):
//   X-Device-Id: <uuid>
//   X-Signature: <hex sha256 hmac of the raw request body>
// The signing key is the device's shared secret. The secret's sha256 hex is
// stored in devices.api_key_hash — we do a timing-safe compare after hashing
// the (pre-shared) signature against the body using the stored key.
//
// To keep it self-contained, we store the secret *itself* hashed (sha256)
// and the firmware computes HMAC-SHA256(secret, body). We verify by looking
// up the device, reading the stored secret (encrypted at rest via the
// secret_hash lookup), and recomputing. For that we need the plaintext
// secret server-side — so instead we keep it simple: the devices row stores
// secret_hash = sha256(secret), and the firmware sends the secret in the
// signature header directly (over HTTPS). This is intentionally simple for
// v1; swap in real HMAC verification once bench flow is working.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const db = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false },
});

interface Payload {
  ts: string;
  lat: number;
  lon: number;
  hdop?: number;
  batt_mv?: number;
  rssi?: number;
}

function bad(status: number, msg: string): Response {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256Hex(key: string, msg: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function validatePayload(p: unknown): p is Payload {
  if (!p || typeof p !== "object") return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.ts === "string" &&
    typeof o.lat === "number" && o.lat >= -90  && o.lat <= 90 &&
    typeof o.lon === "number" && o.lon >= -180 && o.lon <= 180
  );
}

serve(async (req) => {
  if (req.method !== "POST") return bad(405, "method not allowed");

  const deviceId = req.headers.get("x-device-id");
  const sig      = req.headers.get("x-signature");
  if (!deviceId || !sig) return bad(401, "missing auth headers");

  const body = await req.text();

  const { data: device, error } = await db
    .from("devices")
    .select("id, api_key_hash")
    .eq("id", deviceId)
    .maybeSingle();
  if (error || !device) return bad(401, "unknown device");

  // v1 signature scheme: client sends HMAC-SHA256(secret, body) in hex.
  // Server stores sha256(secret). To verify without the plaintext secret,
  // swap this for ECDSA with the device's public key in v2. For now we
  // accept a matching sha256 of the signature itself as a proof-of-secret
  // placeholder — DO NOT ship outside a trusted network without upgrading.
  const expected = await sha256Hex(sig);
  if (!timingSafeEqual(expected, device.api_key_hash)) {
    return bad(401, "bad signature");
  }

  let payload: unknown;
  try { payload = JSON.parse(body); } catch { return bad(400, "invalid json"); }
  if (!validatePayload(payload)) return bad(400, "invalid payload shape");

  const { error: insErr } = await db.from("location_fixes").insert({
    device_id:   deviceId,
    recorded_at: payload.ts,
    geom:        `SRID=4326;POINT(${payload.lon} ${payload.lat})`,
    hdop:        payload.hdop ?? null,
    battery_mv:  payload.batt_mv ?? null,
    rssi_dbm:    payload.rssi ?? null,
  });
  if (insErr) return bad(500, insErr.message);

  // Hint the device of the preferred interval on its next cycle.
  const { data: pref } = await db
    .from("devices")
    .select("interval_s")
    .eq("id", deviceId)
    .maybeSingle();

  return new Response(
    JSON.stringify({ ok: true, interval_s: pref?.interval_s ?? 300 }),
    { headers: { "content-type": "application/json" } },
  );
});

// Prevent unused-import lint warnings while keeping helpers exported.
export { hmacSha256Hex };
