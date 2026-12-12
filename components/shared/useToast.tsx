"use client";

import { useCallback, useEffect, useState } from "react";

const TOAST_MS = 2500;

export function useToast() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [message]);

  const toast = message ? (
    <div className="fixed inset-x-4 bottom-6 z-50 rounded-2xl bg-mint px-4 py-3 text-center font-bold text-stage shadow-xl">
      {message}
    </div>
  ) : null;

  return { toast, show: useCallback((text: string) => setMessage(text), []) };
}
