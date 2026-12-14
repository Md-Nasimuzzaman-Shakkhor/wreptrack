import Link from "next/link";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Wordmark } from "@/components/brand/wordmark";
import { SidebarNav } from "./nav-links";

/** Desktop sidebar (≥1024px). On phones the bottom nav replaces it. */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-gunmetal bg-carbon lg:flex">
      <div className="flex h-14 items-center border-b border-gunmetal px-5">
        <Link href="/home" aria-label="WRepTrack home" className="flex h-full items-center">
          <Wordmark size="sm" />
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        <SidebarNav />
      </div>
      <div className="space-y-3 border-t border-gunmetal p-5">
        <SignatureTechLockup variant="stacked" />
        <p className="font-heading text-sm tracking-[0.18em] text-steel">Built under pressure.</p>
      </div>
    </aside>
  );
}
