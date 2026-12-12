import { Suspense } from "react";
import { PhoneApp } from "@/components/phone/PhoneApp";

export default function PhonePage() {
  return (
    <Suspense>
      <PhoneApp />
    </Suspense>
  );
}
