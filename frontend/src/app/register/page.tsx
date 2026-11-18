import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterView } from "./RegisterView";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterView />
    </Suspense>
  );
}
