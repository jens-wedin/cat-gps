import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "@/lib/supabase";
import { router } from "expo-router";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const sendLink = async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: "catgps://auth-callback" },
    });
    if (error) Alert.alert("Sign-in failed", error.message);
    else setSent(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>cat-gps</Text>
      <Text style={styles.body}>
        {sent
          ? `Check ${email} for a magic link.`
          : "Enter your email to receive a sign-in link."}
      </Text>
      {!sent && (
        <>
          <TextInput
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
          />
          <Pressable style={styles.button} onPress={sendLink}>
            <Text style={styles.buttonText}>Send link</Text>
          </Pressable>
        </>
      )}
      {sent && (
        <Pressable style={styles.button} onPress={() => router.replace("/")}>
          <Text style={styles.buttonText}>Continue</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", backgroundColor: "#fff" },
  h1: { fontSize: 36, fontWeight: "800", marginBottom: 8 },
  body: { color: "#555", marginBottom: 24 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, marginBottom: 12 },
  button: { backgroundColor: "#111", padding: 14, borderRadius: 8, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600" },
});
