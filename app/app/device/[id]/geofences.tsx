import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import MapView, { Polygon, type LatLng as RNLatLng, type MapPressEvent } from "react-native-maps";
import { supabase } from "@/lib/supabase";

type DraftFence = { name: string; points: RNLatLng[] };

// Tap to drop polygon vertices. Long-press the map resets the draft.
// Save writes a row to `public.geofences`.
export default function GeofenceEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [draft, setDraft] = useState<DraftFence>({ name: "", points: [] });
  const [existing, setExisting] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("geofences")
      .select("id, name")
      .eq("device_id", id)
      .then(({ data }) => setExisting(data ?? []));
  }, [id]);

  const addPoint = (e: MapPressEvent) => {
    setDraft((d) => ({ ...d, points: [...d.points, e.nativeEvent.coordinate] }));
  };
  const reset = () => setDraft({ name: "", points: [] });

  const save = async () => {
    if (!id || draft.points.length < 3 || !draft.name.trim()) {
      Alert.alert("Need a name and at least 3 points");
      return;
    }
    // Close the polygon by repeating the first vertex.
    const ring = [...draft.points, draft.points[0]];
    const wkt =
      "POLYGON((" +
      ring.map((p) => `${p.longitude} ${p.latitude}`).join(", ") +
      "))";
    const { error } = await supabase.from("geofences").insert({
      device_id: id,
      name: draft.name.trim(),
      kind: "safe",
      geom: `SRID=4326;${wkt}`,
    });
    if (error) Alert.alert("Save failed", error.message);
    else reset();
  };

  return (
    <View style={styles.container}>
      <MapView style={styles.map} onPress={addPoint} onLongPress={reset}>
        {draft.points.length > 2 && (
          <Polygon
            coordinates={draft.points}
            strokeColor="#111"
            fillColor="rgba(17,17,17,0.2)"
          />
        )}
      </MapView>
      <View style={styles.panel}>
        <TextInput
          placeholder="Fence name (e.g. Home yard)"
          value={draft.name}
          onChangeText={(name) => setDraft((d) => ({ ...d, name }))}
          style={styles.input}
        />
        <Text style={{ color: "#666", marginBottom: 8 }}>
          {draft.points.length} points — tap to add, long-press to reset
        </Text>
        <Pressable style={styles.button} onPress={save}>
          <Text style={styles.buttonText}>Save fence</Text>
        </Pressable>
        {existing.length > 0 && (
          <Text style={styles.listHead}>
            Existing: {existing.map((f) => f.name).join(", ")}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  panel: { padding: 12, backgroundColor: "#fff", borderTopWidth: 1, borderColor: "#eee" },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10, marginBottom: 8 },
  button: { backgroundColor: "#111", padding: 12, borderRadius: 8, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600" },
  listHead: { marginTop: 12, color: "#666" },
});
