import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BadgeCheck, Clock, MapPin, Users } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { changeGym } from "@/features/gyms/actions";
import { uuidSchema } from "@/features/onboarding/schemas";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Gym" };

type Search = { joined?: string; error?: string };

async function GymDetail({
  params,
  searchParams,
}: {
  params: Promise<{ gymId: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ gymId }, sp, profile] = await Promise.all([params, searchParams, requireOnboardedProfile()]);
  if (!uuidSchema.safeParse(gymId).success) notFound();
  const supabase = await createClient();
  const [{ data: gym }, { data: mine }, count] = await Promise.all([
    supabase
      .from("gyms")
      .select("id, name, area, city, location_text, description, status")
      .eq("id", gymId)
      .maybeSingle(),
    supabase.from("gym_memberships").select("gym_id").eq("user_id", profile.id).maybeSingle(),
    supabase.rpc("gym_member_count", { target: gymId }),
  ]);
  if (!gym) notFound();
  const isMine = mine?.gym_id === gym.id;
  // If the count could not be fetched we simply leave it out (never a fake 0).
  const members = count.error ? null : Number(count.data ?? 0);
  const place = [gym.area, gym.city].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      {sp.joined && (
        <p
          role="status"
          className="rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
        >
          ✓ This is now your gym.
        </p>
      )}
      {sp.error && (
        <p
          role="alert"
          className="rounded-sm border border-titanium bg-carbon-raised px-3 py-2.5 text-sm text-platinum"
        >
          <span aria-hidden className="mr-2 font-heading">
            ▲
          </span>
          We couldn&apos;t switch to this gym. Please try again.
        </p>
      )}
      <div className="space-y-3 steel-panel steel-brackets p-5">
        <h2 className="font-heading text-4xl text-platinum">{gym.name}</h2>
        <p className="flex items-center gap-2 text-sm text-titanium">
          <MapPin className="size-4 shrink-0" aria-hidden /> {place}
        </p>
        {gym.location_text && <p className="text-sm text-steel">{gym.location_text}</p>}
        {gym.description && <p className="text-sm leading-relaxed text-steel">{gym.description}</p>}
        <ul className="flex flex-wrap gap-2 pt-1">
          <li className="inline-flex items-center gap-1.5 rounded-sm border border-gunmetal px-2.5 py-1 font-heading text-sm tracking-[0.1em] text-titanium uppercase">
            {gym.status === "verified" ? (
              <>
                <BadgeCheck className="size-4" aria-hidden /> Verified
              </>
            ) : (
              <>
                <Clock className="size-4" aria-hidden /> Awaiting review
              </>
            )}
          </li>
          {members !== null && (
            <li className="inline-flex items-center gap-1.5 rounded-sm border border-gunmetal px-2.5 py-1 font-heading text-sm tracking-[0.1em] text-titanium uppercase">
              <Users className="size-4" aria-hidden /> {members.toLocaleString("en")}{" "}
              {members === 1 ? "member" : "members"}
            </li>
          )}
        </ul>
      </div>
      {gym.status === "pending" && (
        <p className="text-sm text-steel">
          This gym was added by a member and is waiting for review. Only the member who added it can see it
          until it is verified.
        </p>
      )}
      {isMine ? (
        <p className="font-heading text-xl text-titanium">✓ Your gym</p>
      ) : (
        <form action={changeGym}>
          <input type="hidden" name="gymId" value={gym.id} />
          <Button type="submit" size="xl" className="w-full">
            {mine ? "Switch to this gym" : "Join this gym"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function Page({ params, searchParams }: PageProps<"/gyms/[gymId]">) {
  return (
    <>
      <BackLink href="/gyms">Gym directory</BackLink>
      <PageHeader title="Gym" eyebrow="Gym details" page="profile" />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <GymDetail params={params} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </>
  );
}
