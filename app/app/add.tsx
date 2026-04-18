import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "@/lib/supabase";

// Create a new device row. Generates a one-time API secret, shows it to the
// user so they can paste it into the firmware's serial REPL, and stores only
// the hash in the database.
export default function AddDevice() {
  const [name, setName] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);

  const create = async () => {
    if (!name.trim()) return;
    const s = randomHex(32);
    const hash = await sha256Hex(s);
    const { data, error } = await supabase
      .from("devices")
      .insert({ name: name.trim(), api_key_hash: hash, owner_id: (await supabase.auth.getUser()).data.user?.id })
      .select("id")
      .single();
    if (error || !data) {
      Alert.alert("Create failed", error?.message ?? "unknown");
      return;
    }
    setDeviceId(data.id);
    setSecret(s);
  };

  if (secret && deviceId) {
    return (
      <View style={styles.container}>
        <Text style={styles.h1}>Pair the collar</Text>
        <Text style={styles.body}>
          Open the firmware serial REPL and set these values. The secret is
          shown only once.
        </Text>
        <Mono label="device_id" value={deviceId} />
        <Mono label="api_key" value={secret} />
        <Pressable style={styles.done} onPress={() => router.replace("/")}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>Add a cat</Text>
      <TextInput
        placeholder="Name (e.g. Whiskers)"
        value={name}
        onChangeText={setName}
        style={styles.input}
      />
      <Pressable style={styles.done} onPress={create}>
        <Text style={styles.doneText}>Create</Text>
      </Pressable>
    </View>
  );
}

function Mono({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ color: "#666" }}>{label}</Text>
      <Text style={styles.mono} selectable>{value}</Text>
    </View>
  );
}

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  h1: { fontSize: 28, fontWeight: "700", marginBottom: 12 },
  body: { color: "#555", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, marginTop: 12 },
  done: { backgroundColor: "#111", padding: 14, borderRadius: 8, alignItems: "center", marginTop: 16 },
  doneText: { color: "#fff", fontWeight: "600" },
  mono: { fontFamily: "Courier", fontSize: 14, padding: 8, backgroundColor: "#f4f4f5", borderRadius: 6, marginTop: 4 },
});
