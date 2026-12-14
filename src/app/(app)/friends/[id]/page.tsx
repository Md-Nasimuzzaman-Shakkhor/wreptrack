import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarDays, EyeOff, MapPin, Scale, Target } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { UserAvatar } from "@/components/app-shell/user-avatar";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { buttonVariants } from "@/components/ui/button";
import { LoadError, ResultBanner } from "@/features/friends/components/notice";
import { AddButton, AnswerButtons, CancelButton, UnfriendButton } from "@/features/friends/components/people";
import { getMemberProfile, getOverview } from "@/features/friends/queries";
import { relativeDay } from "@/features/friends/logic";
import { uuidSchema } from "@/features/friends/schemas";
import type { MemberProfile } from "@/features/friends/rows";
import { utcIsoDate } from "@/features/home/dates";
import { formatDay } from "@/features/sessions/weight";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";

export const metadata = { title: "Friend" };

type Search = { notice?: string; error?: string };

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span className="mt-0.5 text-steel [&>svg]:size-5" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="label-caps">{label}</p>
        <p className="text-sm text-platinum">{value}</p>
      </div>
    </div>
  );
}

const joinedLabel = (iso: string) =>
  new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

function Hidden({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-steel">
      <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

async function Relationship({ p, back }: { p: MemberProfile; back: string }) {
  if (p.relation === "friends")
    return (
      <>
        <p className="text-sm text-titanium">✓ You are friends</p>
        <UnfriendButton userId={p.id} returnTo={back} />
      </>
    );
  if (p.relation === "sent")
    return (
      <>
        <p className="text-sm text-steel">Request sent. Waiting for their answer.</p>
        <CancelButton userId={p.id} returnTo={back} />
      </>
    );
  if (p.relation === "received") {
    const entries = await getOverview();
    const req = entries?.find((e) => e.state === "incoming" && e.person.id === p.id);
    return req ? (
      <>
        <p className="text-sm text-platinum">{p.displayName} wants to train with you.</p>
        <AnswerButtons requestId={req.requestId} returnTo={back} />
      </>
    ) : (
      <p className="text-sm text-steel">This request is waiting on your Friends page.</p>
    );
  }
  return <AddButton userId={p.id} returnTo={back} />;
}

async function Body({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  await requireOnboardedProfile();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!uuidSchema.safeParse(id).success) notFound();
  const res = await getMemberProfile(id);
  if (res.status === "error") return <LoadError what="this profile" />;
  if (res.status === "missing") notFound();
  const p = res.profile;
  if (p.relation === "self") redirect("/profile");
  const back = `/friends/${p.id}`;
  const today = utcIsoDate();

  return (
    <>
      <ResultBanner notice={sp.notice} error={sp.error} />
      <div className="flex items-center gap-4 steel-panel steel-brackets p-5">
        <UserAvatar path={p.avatarPath} name={p.displayName} className="size-20 shrink-0 text-4xl" />
        <div className="min-w-0">
          <p className="truncate font-heading text-3xl text-platinum">{p.displayName}</p>
          <p className="truncate text-sm text-steel">@{p.username}</p>
          <p className="mt-1 truncate text-xs text-titanium">{p.wrepcheckId}</p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <Suspense fallback={<Skeleton className="h-12" />}>
          <Relationship p={p} back={back} />
        </Suspense>
      </div>

      <section className="mt-6 space-y-3">
        <h2 className="font-heading text-2xl tracking-[0.06em] text-platinum uppercase">About</h2>
        <div className="divide-y divide-gunmetal/60 steel-panel p-4">
          {p.profileVisible ? (
            <>
              <Fact
                icon={<MapPin />}
                label="Gym"
                value={p.gymName ? `${p.gymName}${p.gymCity ? `, ${p.gymCity}` : ""}` : "Not set"}
              />
              {p.weeklyTarget !== null && (
                <Fact icon={<Target />} label="Weekly goal" value={`${p.weeklyTarget} workouts`} />
              )}
              {p.joined && (
                <Fact icon={<CalendarDays />} label="Member since" value={joinedLabel(p.joined)} />
              )}
            </>
          ) : (
            <Hidden>{p.displayName} keeps their profile details private.</Hidden>
          )}
        </div>
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="font-heading text-2xl tracking-[0.06em] text-platinum uppercase">Training</h2>
        <div className="steel-panel p-4">
          {p.activityVisible ? (
            <div className="flex items-end gap-6">
              <div>
                <p className="label-caps">Last 30 days</p>
                <p className="font-numeric text-5xl leading-none text-platinum">{p.workouts30d ?? 0}</p>
                <p className="text-xs text-steel">{p.workouts30d === 1 ? "workout" : "workouts"}</p>
              </div>
              <div className="min-w-0 pb-1">
                <p className="label-caps">Last workout</p>
                <p className="text-sm text-platinum">
                  {p.lastWorkout
                    ? `${relativeDay(p.lastWorkout, today)}${relativeDay(p.lastWorkout, today) === formatDay(p.lastWorkout) ? "" : ` · ${formatDay(p.lastWorkout)}`}`
                    : "None yet"}
                </p>
              </div>
            </div>
          ) : (
            <Hidden>{p.displayName} doesn&apos;t share their training activity.</Hidden>
          )}
        </div>
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="font-heading text-2xl tracking-[0.06em] text-platinum uppercase">Compare lifts</h2>
        {p.weightsVisible ? (
          <Link href={`${back}/compare`} className={buttonVariants({ size: "lg", className: "w-full" })}>
            <Scale aria-hidden /> Compare our lifts
          </Link>
        ) : (
          <div className="steel-panel p-4">
            <Hidden>
              {p.displayName} hasn&apos;t shared their weights, so lifts can&apos;t be compared. Friends never
              see each other&apos;s weights unless the owner turns sharing on.
            </Hidden>
          </div>
        )}
      </section>
    </>
  );
}

export default function FriendPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <>
      <BackLink href="/friends">Friends</BackLink>
      <PageHeader title="Profile" eyebrow="Gym friend" page="friends" />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Body params={params} searchParams={searchParams} />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
