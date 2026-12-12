import type { RoomNotifier } from "./ports";

export interface ThrottledNotifierOptions {
  windowMs: number;
  send: (roomId: string) => Promise<void>;
  onError: (roomId: string, error: unknown) => void;
}

interface RoomWindow {
  pending: boolean;
}

/**
 * Sends at most one notice per room per window: the first change goes out at once and any
 * burst after it collapses into a single trailing notice. Realtime counts one message per
 * listening screen, so a burst of 16 votes must not become 16 × screens messages.
 */
export function createThrottledNotifier({ windowMs, send, onError }: ThrottledNotifierOptions): RoomNotifier {
  if (!(windowMs > 0)) throw new Error(`windowMs debe ser positivo, recibido: ${windowMs}`);
  const windows = new Map<string, RoomWindow>();

  function dispatch(roomId: string): void {
    send(roomId).catch((error: unknown) => onError(roomId, error));
  }

  function openWindow(roomId: string, roomWindow: RoomWindow): void {
    setTimeout(() => {
      if (!roomWindow.pending) {
        windows.delete(roomId);
        return;
      }
      roomWindow.pending = false;
      dispatch(roomId);
      openWindow(roomId, roomWindow);
    }, windowMs);
  }

  return {
    roomChanged(roomId) {
      const current = windows.get(roomId);
      if (current) {
        current.pending = true;
        return;
      }
      const roomWindow: RoomWindow = { pending: false };
      windows.set(roomId, roomWindow);
      dispatch(roomId);
      openWindow(roomId, roomWindow);
    },
  };
}
