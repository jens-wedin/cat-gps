import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { usePushRegistration } from "@/hooks/usePushRegistration";
import type { Session } from "@supabase/supabase-js";

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  usePushRegistration(session?.user.id ?? null);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="auth" options={{ title: "Sign in" }} />
      <Stack.Screen name="device/[id]" options={{ title: "Live" }} />
      <Stack.Screen name="device/[id]/geofences" options={{ title: "Geofences" }} />
      <Stack.Screen name="device/[id]/settings" options={{ title: "Settings" }} />
      <Stack.Screen name="add" options={{ title: "Add device" }} />
    </Stack>
  );
}
