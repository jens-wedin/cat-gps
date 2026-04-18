import { Link, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { useDeviceFixes } from "@/hooks/useDeviceFixes";

export default function LiveMap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { points, latest } = useDeviceFixes(id ?? null, 24);

  const coords = useMemo(
    () => points.map((p) => ({ latitude: p.lat, longitude: p.lon })),
    [points],
  );

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={
          latest
            ? {
                latitude: latest.lat,
                longitude: latest.lon,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }
            : undefined
        }
      >
        {coords.length > 1 && (
          <Polyline coordinates={coords} strokeWidth={3} strokeColor="#111" />
        )}
        {latest && (
          <Marker
            coordinate={{ latitude: latest.lat, longitude: latest.lon }}
            title="Last fix"
            description={new Date(latest.ts).toLocaleString()}
          />
        )}
      </MapView>
      <View style={styles.bar}>
        <Text style={styles.barText}>
          {latest
            ? `Last fix ${timeAgo(latest.ts)}`
            : "Waiting for first fix…"}
        </Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Link href={`/device/${id}/geofences`} asChild>
            <Pressable style={styles.chip}><Text>Fences</Text></Pressable>
          </Link>
          <Link href={`/device/${id}/settings`} asChild>
            <Pressable style={styles.chip}><Text>Settings</Text></Pressable>
          </Link>
        </View>
      </View>
    </View>
  );
}

function timeAgo(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  bar: { position: "absolute", bottom: 16, left: 16, right: 16,
         backgroundColor: "rgba(255,255,255,0.95)", borderRadius: 12,
         padding: 12, flexDirection: "row", justifyContent: "space-between",
         alignItems: "center" },
  barText: { fontWeight: "600" },
  chip: { backgroundColor: "#eee", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
});
