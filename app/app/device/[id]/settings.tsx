import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase, type Device } from "@/lib/supabase";

export default function DeviceSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [device, setDevice] = useState<Device | null>(null);
  const [name, setName] = useState("");
  const [interval, setInterval] = useState("300");

  useEffect(() => {
    if (!id) return;
    supabase
      .from("devices")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (!data) return;
        setDevice(data as Device);
        setName(data.name);
        setInterval(String(data.interval_s));
      });
  }, [id]);

  const save = async () => {
    if (!id) return;
    const { error } = await supabase
      .from("devices")
      .update({ name, interval_s: Number(interval) || 300 })
      .eq("id", id);
    if (error) Alert.alert("Save failed", error.message);
    else router.back();
  };

  const remove = async () => {
    if (!id) return;
    Alert.alert("Delete device?", "This removes all fixes and fences.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await supabase.from("devices").delete().eq("id", id);
          router.replace("/");
        },
      },
    ]);
  };

  if (!device) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Name</Text>
      <TextInput value={name} onChangeText={setName} style={styles.input} />

      <Text style={styles.label}>Ingest interval (seconds)</Text>
      <TextInput
        value={interval}
        onChangeText={setInterval}
        keyboardType="number-pad"
        style={styles.input}
      />

      <Pressable style={styles.save} onPress={save}>
        <Text style={styles.saveText}>Save</Text>
      </Pressable>

      <Pressable style={styles.delete} onPress={remove}>
        <Text style={styles.deleteText}>Delete device</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  label:     { fontWeight: "600", marginTop: 12, marginBottom: 4 },
  input:     { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 10 },
  save:      { backgroundColor: "#111", padding: 14, borderRadius: 8, marginTop: 24, alignItems: "center" },
  saveText:  { color: "#fff", fontWeight: "600" },
  delete:    { padding: 14, marginTop: 12, alignItems: "center" },
  deleteText:{ color: "#c00", fontWeight: "600" },
});
