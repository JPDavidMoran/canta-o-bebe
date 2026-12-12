import { publicEnv } from "@/lib/config/publicEnv";

/** The URL the TV's QR code points to. */
export function joinUrl(code: string): string {
  return `${publicEnv().siteUrl.replace(/\/$/, "")}/?room=${code}`;
}
