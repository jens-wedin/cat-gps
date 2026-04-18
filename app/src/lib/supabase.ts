import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import "react-native-url-polyfill/auto";

const extra = Constants.expoConfig?.extra ?? {};
const url = extra.supabaseUrl as string;
const anonKey = extra.supabaseAnonKey as string;

if (!url || !anonKey || url.includes("PLACEHOLDER")) {
  console.warn("supabase: set extra.supabaseUrl / extra.supabaseAnonKey in app.json");
}

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type Fix = {
  id: number;
  device_id: string;
  recorded_at: string;
  received_at: string;
  geom: string; // WKB hex — use lat/lon from server-side view instead
  hdop: number | null;
  battery_mv: number | null;
  rssi_dbm: number | null;
};

export type Device = {
  id: string;
  owner_id: string;
  name: string;
  interval_s: number;
  created_at: string;
};
