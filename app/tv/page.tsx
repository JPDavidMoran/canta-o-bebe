import { Suspense } from "react";
import { TvApp } from "@/components/tv/TvApp";

export default function TvPage() {
  return (
    <Suspense>
      <TvApp />
    </Suspense>
  );
}
