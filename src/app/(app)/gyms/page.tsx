import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, MapPin, Search } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Button } from "@/components/ui/button";
import { requestNewGym } from "@/features/gyms/actions";
import { RequestGymForm } from "@/features/onboarding/components/request-gym-form";
import { sanitizeSearch } from "@/features/onboarding/schemas";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Gym directory" };

type Search = { q?: string; error?: string };

async function Directory({ searchParams }: { searchParams: Promise<Search> }) {
  const profile = await requireOnboardedProfile();
  const { q = "", error } = await searchParams;
  const term = sanitizeSearch(q);
  const supabase = await createClient();
  let query = supabase.from("gyms").select("id, name, area, city, status").order("name").limit(30);
  if (term) query = query.or(`name.ilike.%${term}%,city.ilike.%${term}%,area.ilike.%${term}%`);
  const [{ data: gyms, error: dbError }, { data: mine }] = await Promise.all([
    query,
    supabase.from("gym_memberships").select("gym_id").eq("user_id", profile.id).maybeSingle(),
  ]);

  return (
    <div className="space-y-8">
      <form role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Search gyms by name, area or city
        </label>
        <input
          id="q"
          name="q"
          defaultValue={term}
          placeholder="Search by gym name or city"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-sm border border-gunmetal bg-obsidian px-3 text-platinum placeholder:text-steel/70 hover:border-steel focus-visible:border-titanium focus-visible:outline-none"
        />
        <Button type="submit" variant="outline" size="lg" aria-label="Search">
          <Search aria-hidden />
        </Button>
      </form>
      {(error || dbError) && (
        <p role="alert" className="text-sm text-platinum">
          ▲ Something went wrong. Please try again.
        </p>
      )}
      <ul className="space-y-2" aria-label="Gyms">
        {(gyms ?? []).map((g) => (
          <li key={g.id}>
            <Link
              href={`/gyms/${g.id}`}
              className="flex min-h-16 items-center gap-3 steel-panel p-3 hover:border-titanium focus-visible:border-titanium focus-visible:outline-none"
            >
              <MapPin className="size-5 shrink-0 text-steel" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-xl text-platinum">{g.name}</p>
                <p className="truncate text-xs text-steel">
                  {[g.area, g.city].filter(Boolean).join(", ")}
                  {g.status === "pending" ? " · awaiting review" : ""}
                </p>
              </div>
              {mine?.gym_id === g.id && (
                <span className="rounded-sm border border-titanium px-2 py-0.5 font-heading text-xs tracking-[0.1em] text-titanium uppercase">
                  Your gym
                </span>
              )}
              <ChevronRight className="size-5 shrink-0 text-steel" aria-hidden />
            </Link>
          </li>
        ))}
        {gyms?.length === 0 && (
          <li className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
            {term ? `No gym matches “${term}”. ` : "No gyms are listed yet. "}Add yours below.
          </li>
        )}
      </ul>
      <section className="space-y-4 border-t border-gunmetal pt-6" aria-labelledby="add-gym">
        <h2 id="add-gym" className="font-heading text-2xl text-platinum">
          Can&apos;t find your gym?
        </h2>
        <p className="text-sm text-steel">
          New gyms are reviewed before everyone can see them. You can still join yours straight away.
        </p>
        <RequestGymForm action={requestNewGym} />
      </section>
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/gyms">) {
  return (
    <>
      <BackLink href="/profile">Profile</BackLink>
      <PageHeader title="Gym directory" eyebrow="Find your gym" page="profile" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Directory searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </>
  );
}
