"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/config/publicEnv";

let client: SupabaseClient | undefined;

/** Anon client: read-only by RLS, used for snapshots and Realtime subscriptions. */
export function browserSupabase(): SupabaseClient {
  if (client) return client;
  const env = publicEnv();
  client = createClient(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false } });
  return client;
}
