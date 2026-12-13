import { Suspense } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { joinGym } from "@/features/onboarding/actions";
import { RequestGymForm } from "@/features/onboarding/components/request-gym-form";
import { StepHeader } from "@/features/onboarding/components/step-header";
import { sanitizeSearch } from "@/features/onboarding/schemas";
import { requireOnboardingProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Choose your gym" };

async function Gyms({ searchParams }: { searchParams: Promise<{ q?: string; error?: string }> }) {
  await requireOnboardingProfile();
  const { q = "", error } = await searchParams;
  const term = sanitizeSearch(q);
  const supabase = await createClient();
  let query = supabase.from("gyms").select("id, name, area, city, status").order("name").limit(20);
  if (term) query = query.or(`name.ilike.%${term}%,city.ilike.%${term}%,area.ilike.%${term}%`);
  const { data: gyms, error: dbError } = await query;

  return (
    <div className="space-y-8">
      <form role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Search gyms by name or city
        </label>
        <input
          id="q"
          name="q"
          defaultValue={term}
          placeholder="Search by gym name or city"
          className="h-12 min-w-0 flex-1 rounded-sm border border-gunmetal bg-obsidian px-3 text-platinum placeholder:text-steel/70 hover:border-steel focus-visible:border-titanium focus-visible:outline-none"
        />
        <Button type="submit" variant="outline" size="lg">
          Search
        </Button>
      </form>
      {(error || dbError) && (
        <p role="alert" className="text-sm text-platinum">
          ▲ Something went wrong. Please try again.
        </p>
      )}
      <ul className="space-y-2" aria-label="Gyms">
        {(gyms ?? []).map((g) => (
          <li key={g.id} className="flex items-center gap-3 steel-panel p-3">
            <MapPin className="size-5 shrink-0 text-steel" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate font-heading text-xl text-platinum">{g.name}</p>
              <p className="truncate text-xs text-steel">
                {[g.area, g.city].filter(Boolean).join(", ")}
                {g.status === "pending" ? " · awaiting review" : ""}
              </p>
            </div>
            <form action={joinGym}>
              <input type="hidden" name="gymId" value={g.id} />
              <Button type="submit" size="sm" className="h-11">
                Join
              </Button>
            </form>
          </li>
        ))}
        {gyms?.length === 0 && (
          <li className="rounded-sm border border-dashed border-gunmetal p-4 text-sm text-steel">
            {term ? `No gym matches “${term}”. ` : "No gyms are listed yet. "}Add yours below — it takes 20
            seconds.
          </li>
        )}
      </ul>
      <section className="space-y-4 border-t border-gunmetal pt-6" aria-labelledby="add-gym">
        <h2 id="add-gym" className="font-heading text-2xl text-platinum">
          Can&apos;t find your gym?
        </h2>
        <RequestGymForm />
      </section>
    </div>
  );
}

export default function GymStepPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  return (
    <>
      <StepHeader
        step={1}
        title="Your gym"
        intro="Pick the gym you train at. New gyms are reviewed before they appear for everyone."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-sm bg-carbon-raised" />}>
        <Gyms searchParams={searchParams} />
      </Suspense>
    </>
  );
}
