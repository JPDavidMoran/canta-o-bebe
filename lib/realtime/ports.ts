/** Tells every screen of a room that its state changed, so they reload it. */
export interface RoomNotifier {
  roomChanged(roomId: string): void;
}
