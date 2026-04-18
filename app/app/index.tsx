import { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Link, Redirect } from "expo-router";
import { supabase, type Device } from "@/lib/supabase";

export default function DeviceList() {
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("devices")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => setDevices((data ?? []) as Device[]));
  }, [userId]);

  if (!ready) return null;
  if (!userId) return <Redirect href="/auth" />;

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>Cats</Text>
      <FlatList
        data={devices}
        keyExtractor={(d) => d.id}
        ListEmptyComponent={<Text style={styles.empty}>No devices yet.</Text>}
        renderItem={({ item }) => (
          <Link href={`/device/${item.id}`} asChild>
            <Pressable style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>every {item.interval_s}s</Text>
            </Pressable>
          </Link>
        )}
      />
      <Link href="/add" asChild>
        <Pressable style={styles.fab}>
          <Text style={styles.fabText}>+ Add device</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  h1:        { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  empty:     { color: "#666", marginTop: 24, textAlign: "center" },
  card:      { padding: 16, borderRadius: 12, backgroundColor: "#f4f4f5", marginBottom: 8 },
  name:      { fontSize: 18, fontWeight: "600" },
  meta:      { color: "#666", marginTop: 4 },
  fab:       { position: "absolute", bottom: 24, right: 24, backgroundColor: "#111",
               paddingHorizontal: 20, paddingVertical: 14, borderRadius: 999 },
  fabText:   { color: "#fff", fontWeight: "600" },
});
