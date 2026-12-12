"use client";

import { hostApi } from "@/lib/client/hostApi";
import { Button } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

export function LogoutButton({ onSignedOut }: { onSignedOut: () => void }) {
  const { run, pending } = useAction();
  return (
    <Button tone="ghost" className="text-sm" disabled={pending} onClick={async () => { if (await run(hostApi.logout)) onSignedOut(); }}>
      Cerrar sesión
    </Button>
  );
}
