import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ROOM_CHANGED_EVENT, roomChannelName } from "./roomChannel";

/** Sends one Broadcast over REST; the server never needs to hold a socket open. */
export function createBroadcastSender(db: SupabaseClient) {
  return async (roomId: string): Promise<void> => {
    const channel = db.channel(roomChannelName(roomId));
    try {
      await channel.httpSend(ROOM_CHANGED_EVENT, {});
    } finally {
      await db.removeChannel(channel);
    }
  };
}
