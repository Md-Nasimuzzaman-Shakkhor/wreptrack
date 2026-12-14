import Link from "next/link";
import { Suspense } from "react";
import { BadgeCheck, LogOut, MapPin, ShieldCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { UserAvatar } from "@/components/app-shell/user-avatar";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { InstallApp } from "@/components/pwa/install-app";
import { Button, buttonVariants } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";
import { getUser, requireOnboardedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Profile" };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-gunmetal/60 py-3 last:border-0">
      <dt className="label-caps">{label}</dt>
      <dd className="text-right text-sm text-platinum">{value}</dd>
    </div>
  );
}

async function ProfileCard() {
  const profile = await requireOnboardedProfile();
  const user = await getUser();
  const supabase = await createClient();
  const { data: membership } = await supabase
    .from("gym_memberships")
    .select("gyms(id, name, city)")
    .eq("user_id", profile.id)
    .maybeSingle();
  const gym = membership?.gyms as
    | { id: string; name: string; city: string }
    | { id: string; name: string; city: string }[]
    | null
    | undefined;
  const g = Array.isArray(gym) ? gym[0] : gym;
  const joined = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(
    new Date(profile.created_at),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 steel-panel steel-brackets p-5">
        <UserAvatar path={profile.avatar_path} name={profile.display_name} className="size-20 text-4xl" />
        <div className="min-w-0">
          <p className="truncate font-heading text-3xl text-platinum">{profile.display_name}</p>
          <p className="truncate text-sm text-steel">@{profile.username}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-titanium">
            <BadgeCheck className="size-4" aria-hidden />{" "}
            {user?.email_confirmed_at ? "Email verified" : "Email not verified"}
          </p>
        </div>
      </div>
      <dl className="steel-panel px-5">
        <Row label="WRepCheck ID" value={profile.wrepcheck_id} />
        <Row label="Gym" value={g ? `${g.name}, ${g.city}` : "Not set"} />
        <Row label="Weekly goal" value={`${profile.weekly_target} workouts`} />
        <Row label="Weight unit" value={profile.weight_unit.toUpperCase()} />
        <Row label="Member since" value={joined} />
      </dl>
      <Link
        href={g ? `/gyms/${g.id}` : "/gyms"}
        className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}
      >
        <MapPin aria-hidden /> {g ? "Gym details & change gym" : "Find your gym"}
      </Link>
      <Link
        href="/profile/privacy"
        className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}
      >
        <ShieldCheck aria-hidden /> Privacy &amp; sharing
      </Link>
      <InstallApp />
      <form action={logout}>
        <Button type="submit" variant="outline" size="lg" className="w-full">
          <LogOut aria-hidden /> Log out
        </Button>
      </form>
      <Link
        href="/profile/delete"
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 text-sm text-steel underline underline-offset-4 hover:text-platinum"
      >
        <Trash2 className="size-4" aria-hidden /> Delete my account
      </Link>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" eyebrow="Your account" page="profile" />
      <Suspense fallback={<div className="h-72 animate-pulse rounded-sm bg-carbon-raised" />}>
        <ProfileCard />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
