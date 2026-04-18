import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { supabase } from "@/lib/supabase";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerForPushAsync(): Promise<string | null> {
  if (!Device.isDevice) return null;

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== "granted") return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  return token;
}

// Register for Expo push and persist the token on the user's profile row so
// the notify-geofence edge function can reach the device.
export function usePushRegistration(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    (async () => {
      const token = await registerForPushAsync();
      if (!token) return;
      await supabase
        .from("profiles")
        .upsert(
          { user_id: userId, expo_push_token: token, updated_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
    })();
  }, [userId]);
}
