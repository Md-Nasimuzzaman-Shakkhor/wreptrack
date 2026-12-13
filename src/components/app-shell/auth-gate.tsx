import type { ReactNode } from "react";
import { requireOnboardedProfile } from "@/lib/auth/session";

/** Verifies (against the Auth server) that a finished account is signed in before any page content renders. */
export async function AuthGate({ children }: { children: ReactNode }) {
  await requireOnboardedProfile();
  return <>{children}</>;
}
