// notify-geofence: fan out geofence enter/exit events to Expo push.
//
// Invocation model: a Postgres webhook on inserts into
// public.geofence_events calls this function with the new row as `record`.
// The function looks up the device owner, the owner's expo_push_token, and
// the fence name, then calls the Expo push API.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

interface WebhookPayload {
  type: "INSERT";
  table: string;
  record: {
    id: number;
    device_id: string;
    fence_id: string | null;
    kind: "enter" | "exit";
    occurred_at: string;
  };
}

serve(async (req) => {
  const payload = (await req.json()) as WebhookPayload;
  const { device_id, fence_id, kind } = payload.record;

  const { data: device } = await db
    .from("devices")
    .select("owner_id, name")
    .eq("id", device_id)
    .maybeSingle();
  if (!device) return new Response("no device", { status: 404 });

  const { data: profile } = await db
    .from("profiles")
    .select("expo_push_token")
    .eq("user_id", device.owner_id)
    .maybeSingle();
  if (!profile?.expo_push_token) return new Response("no token", { status: 204 });

  let fenceName = "area";
  if (fence_id) {
    const { data: fence } = await db
      .from("geofences")
      .select("name")
      .eq("id", fence_id)
      .maybeSingle();
    if (fence?.name) fenceName = fence.name;
  }

  const title = kind === "exit"
    ? `${device.name} left ${fenceName}`
    : `${device.name} entered ${fenceName}`;

  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      to: profile.expo_push_token,
      sound: "default",
      title,
      body: new Date(payload.record.occurred_at).toLocaleTimeString(),
      data: { device_id, fence_id, kind },
    }),
  });

  return new Response(JSON.stringify({ ok: res.ok }), {
    headers: { "content-type": "application/json" },
  });
});
