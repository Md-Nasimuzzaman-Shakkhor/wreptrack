import { ChartSpline, Dumbbell, House, UsersRound, UserRound, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** The five main sections. Order matches the mobile bottom navigation. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/workout", label: "Workout", icon: Dumbbell },
  { href: "/progress", label: "Progress", icon: ChartSpline },
  { href: "/friends", label: "Friends", icon: UsersRound },
  { href: "/profile", label: "Profile", icon: UserRound },
] as const;
