import { Suspense } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { Button } from "@/components/ui/button";
import { utcIsoDate } from "@/features/home/dates";
import { FeedSection, LeaderboardSection } from "@/features/friends/components/activity";
import { LoadError, ResultBanner } from "@/features/friends/components/notice";
import {
  FriendsListSection,
  PeopleList,
  PersonRow,
  RelationAction,
  RequestsSection,
} from "@/features/friends/components/people";
import {
  getFriendFeed,
  getGymMates,
  getLeaderboard,
  getOverview,
  searchMembers,
} from "@/features/friends/queries";
import { sanitizeMemberSearch } from "@/features/friends/schemas";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { Skeleton } from "@/features/workouts/components/shared";

export const metadata = { title: "Friends" };

type Search = { q?: string; notice?: string; error?: string };

function SearchBox({ q }: { q: string }) {
  return (
    <form method="get" action="/friends" role="search" className="space-y-2">
      <label htmlFor="friend-q" className="label-caps">
        Find a gym friend
      </label>
      <div className="flex gap-2">
        <input
          id="friend-q"
          name="q"
          type="search"
          defaultValue={q}
          minLength={3}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Username or WRepCheck ID"
          className="h-12 min-w-0 flex-1 rounded-sm border border-gunmetal bg-obsidian px-3 text-base text-platinum placeholder:text-steel/70 hover:border-steel focus-visible:border-titanium focus-visible:outline-none"
        />
        <Button type="submit" size="lg" aria-label="Search">
          <Search aria-hidden />
        </Button>
      </div>
      <p className="text-xs text-steel">
        At least 3 letters of a username, or a full WRepCheck ID like WRC-7X4K2P8Q.
      </p>
    </form>
  );
}

async function SearchResults({ q }: { q: string }) {
  if (q.length < 3) return <p className="text-sm text-steel">Type at least 3 characters to search.</p>;
  const people = await searchMembers(q);
  if (people === null) return <LoadError what="the search" />;
  const returnTo = `/friends?q=${encodeURIComponent(q)}`;
  return people.length === 0 ? (
    <p className="steel-panel p-4 text-sm text-steel">
      No one found for “{q}”. Check the spelling, or ask your friend for their WRepCheck ID (it&apos;s on
      their Profile).
    </p>
  ) : (
    <PeopleList title="Results">
      {people.map((p) => (
        <PersonRow key={p.id} person={p} note={p.wrepcheckId}>
          <RelationAction person={p} returnTo={returnTo} />
        </PersonRow>
      ))}
    </PeopleList>
  );
}

async function Overview() {
  const entries = await getOverview();
  if (entries === null) return <LoadError what="your friends" />;
  return (
    <>
      <RequestsSection entries={entries} returnTo="/friends" />
      <FriendsListSection entries={entries} />
    </>
  );
}

async function Feed() {
  const items = await getFriendFeed();
  if (items === null) return <LoadError what="your friends' activity" />;
  return <FeedSection items={items} today={utcIsoDate()} />;
}

async function Board() {
  const board = await getLeaderboard();
  if (board === null) return <LoadError what="the weekly ranking" />;
  return <LeaderboardSection week={board.weekStart} rows={board.rows} />;
}

async function GymMates() {
  const people = await getGymMates();
  if (people === null) return <LoadError what="people at your gym" />;
  if (people.length === 0) return null;
  return (
    <PeopleList title="People at your gym">
      {people.map((p) => (
        <PersonRow key={p.id} person={p}>
          <RelationAction person={p} returnTo="/friends" />
        </PersonRow>
      ))}
    </PeopleList>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  await requireOnboardedProfile();
  const sp = await searchParams;
  const q = sanitizeMemberSearch(sp.q);
  return (
    <div className="space-y-8">
      <ResultBanner notice={sp.notice} error={sp.error} />
      <SearchBox q={q} />
      {q && (
        <Suspense fallback={<Skeleton className="h-28" />}>
          <SearchResults q={q} />
        </Suspense>
      )}
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Overview />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Board />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Feed />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-28" />}>
        <GymMates />
      </Suspense>
    </div>
  );
}

export default function FriendsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <>
      <PageHeader title="Friends" eyebrow="Your gym crew" page="friends" />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Content searchParams={searchParams} />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
