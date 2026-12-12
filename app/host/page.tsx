import type { Metadata } from "next";
import { HostApp } from "@/components/host/HostApp";

export const metadata: Metadata = { title: "Host · Canta o Bebe", robots: { index: false } };

export default function HostPage() {
  return <HostApp />;
}
