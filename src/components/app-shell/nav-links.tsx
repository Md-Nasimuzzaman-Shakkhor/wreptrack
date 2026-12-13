"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

function useIsActive() {
  const pathname = usePathname();
  const within = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  // The gym directory is reached from Profile, so Profile stays highlighted there.
  return (href: string) => within(href) || (href === "/profile" && within("/gyms"));
}

type IsActive = (href: string) => boolean;
const noneActive: IsActive = () => false;

/**
 * The current URL is only known at request time, so reading it needs a Suspense boundary (required on pages with
 * a variable segment such as /workout/days/[dayId]). While it loads we show the same links with nothing highlighted,
 * so the navigation is never missing and nothing shifts.
 */

/** Fixed bottom navigation for phones. 64px tall, 5 equal targets, safe-area aware. */
export function BottomNav() {
  return (
    <Suspense fallback={<BottomNavView isActive={noneActive} />}>
      <BottomNavLive />
    </Suspense>
  );
}

function BottomNavLive() {
  return <BottomNavView isActive={useIsActive()} />;
}

function BottomNavView({ isActive }: { isActive: IsActive }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gunmetal bg-carbon/95 pb-safe backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-1 transition-colors",
                  active ? "text-platinum" : "text-steel active:text-titanium",
                )}
              >
                {active && <span aria-hidden className="absolute top-0 h-0.5 w-8 bg-platinum" />}
                <Icon className="size-[1.4rem]" strokeWidth={active ? 2.2 : 1.7} aria-hidden />
                <span className="font-heading text-[0.8rem] tracking-[0.1em]">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Vertical navigation for the desktop sidebar. */
export function SidebarNav() {
  return (
    <Suspense fallback={<SidebarNavView isActive={noneActive} />}>
      <SidebarNavLive />
    </Suspense>
  );
}

function SidebarNavLive() {
  return <SidebarNavView isActive={useIsActive()} />;
}

function SidebarNavView({ isActive }: { isActive: IsActive }) {
  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex h-12 items-center gap-3 border-l-2 px-4 font-heading text-xl tracking-[0.08em] transition-colors",
                  active
                    ? "border-platinum bg-carbon-raised text-platinum"
                    : "border-transparent text-steel hover:bg-carbon-raised/60 hover:text-titanium",
                )}
              >
                <Icon className="size-5" strokeWidth={active ? 2.2 : 1.7} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
