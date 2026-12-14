import { Suspense } from "react";
import { AuthGate } from "@/components/app-shell/auth-gate";
import { AppHeader } from "@/components/app-shell/app-header";
import { BottomNav } from "@/components/app-shell/nav-links";
import { Sidebar } from "@/components/app-shell/sidebar";
import { SyncBannerSlot } from "@/features/offline/sync-banner-slot";

/**
 * Shared layout for every authenticated page. The header (with the community counter) lives HERE, once,
 * so the counter appears identically on Home, Workout, Progress, Friends, Profile and exercise detail.
 * Every page is wrapped in AuthGate, which verifies a finished account server-side.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Sidebar />
      <div className="flex min-h-dvh flex-col lg:pl-64">
        <AppHeader />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pb-12">
          <Suspense fallback={null}>
            <SyncBannerSlot />
          </Suspense>
          <Suspense
            fallback={<div className="h-48 animate-pulse rounded-sm bg-carbon-raised" aria-label="Loading" />}
          >
            <AuthGate>{children}</AuthGate>
          </Suspense>
        </main>
        <footer className="hidden border-t border-gunmetal/70 px-8 py-4 text-xs text-steel lg:block">
          WRepTrack — A Signature7 Tech Product. · Built with discipline by Signature7 Tech.
        </footer>
      </div>
      <BottomNav />
    </>
  );
}
