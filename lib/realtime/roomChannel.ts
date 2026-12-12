/** Shared by the server (sender) and the screens (listeners): both must agree on these names. */
export const ROOM_CHANGED_EVENT = "room_changed";

export function roomChannelName(roomId: string): string {
  return `room:${roomId}`;
}
