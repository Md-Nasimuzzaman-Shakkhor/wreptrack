import { Suspense } from "react";
import { PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { utcIsoDate } from "@/features/home/dates";
import { CALENDAR_MONTHS_BACK, getHomeSessions, getMyGym, getRecentProgress } from "@/features/home/queries";
import { HomeOverview } from "@/features/home/components/home-overview";
import {
  HomeHero,
  LatestProgression,
  LoadError,
  RecentRecords,
  RecentWorkouts,
  TodayShortcut,
} from "@/features/home/components/home-sections";
import { getOpenDraft } from "@/features/sessions/queries";
import { requireOnboardedProfile } from "@/lib/auth/session";
import { Skeleton } from "@/features/workouts/components/shared";

export const metadata = { title: "Home" };

async function Dashboard() {
  const profile = await requireOnboardedProfile();
  const [sessions, progress, gym, draft] = await Promise.all([
    getHomeSessions(),
    getRecentProgress(),
    getMyGym(profile.id),
    getOpenDraft(),
  ]);

  return (
    <div className="space-y-4">
      <HomeHero
        name={profile.display_name}
        username={profile.username}
        avatarPath={profile.avatar_path}
        gym={gym}
      />
      <TodayShortcut draft={draft ? { id: draft.id, title: draft.title } : null} />

      {/* wide screens: calendar on the left, lists on the right. phones: one column in the same order. */}
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
        <div className="space-y-4">
          {/* a failed load is said out loud: never a made-up zero */}
          {sessions ? (
            <HomeOverview
              serverToday={utcIsoDate()}
              target={profile.weekly_target}
              monthsBack={CALENDAR_MONTHS_BACK}
              sessions={sessions}
            />
          ) : (
            <LoadError what="your workouts" />
          )}
        </div>
        <div className="space-y-4">
          {sessions && <RecentWorkouts sessions={sessions} />}
          {progress ? (
            <>
              <LatestProgression rows={progress} />
              <RecentRecords rows={progress} />
            </>
          ) : (
            <LoadError what="your progress" />
          )}
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Home" eyebrow="Your overview" page="home" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Dashboard />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
