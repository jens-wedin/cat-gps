import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type LatLng = { lat: number; lon: number; ts: string; id: number };

// Postgres ST_AsGeoJSON via a view would be nicer; for v1 parse the WKB
// client-side or select lat/lon through a generated column. We ship a simple
// RPC approach: `select id, recorded_at, st_y(geom::geometry) as lat,
// st_x(geom::geometry) as lon from location_fixes ...` via a view added later.
//
// For now, select through an RPC `get_fixes(device_id uuid, since timestamptz)`
// that returns { id, ts, lat, lon }. Create it in a later migration when you
// wire real queries.

export function useDeviceFixes(deviceId: string | null, sinceHours = 24) {
  const [points, setPoints] = useState<LatLng[]>([]);
  const [latest, setLatest] = useState<LatLng | null>(null);

  useEffect(() => {
    if (!deviceId) return;

    let cancelled = false;
    const since = new Date(Date.now() - sinceHours * 3600 * 1000).toISOString();

    (async () => {
      const { data, error } = await supabase.rpc("get_fixes", {
        device: deviceId,
        since,
      });
      if (cancelled || error || !data) return;
      const rows = data as LatLng[];
      setPoints(rows);
      if (rows.length) setLatest(rows[rows.length - 1]);
    })();

    const channel = supabase
      .channel(`fixes:${deviceId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "location_fixes",
          filter: `device_id=eq.${deviceId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: number;
            recorded_at: string;
            geom: string;
          };
          // Server should expose lat/lon; if the realtime row only has WKB,
          // refetch the latest row via the RPC to stay simple.
          supabase
            .rpc("get_latest_fix", { device: deviceId })
            .then(({ data }) => {
              if (!data || cancelled) return;
              const next = data as LatLng;
              setLatest(next);
              setPoints((prev) => [...prev, next].slice(-500));
            });
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [deviceId, sinceHours]);

  return { points, latest };
}
