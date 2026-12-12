"use client";

import { useCallback, useState } from "react";
import { errorMessage } from "@/lib/client/api";

/** Runs an async action, exposing `pending` and a friendly `error` for the UI. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setPending(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    } finally {
      setPending(false);
    }
  }, []);

  return { run, pending, error };
}
