import Link from "next/link";
import { Suspense } from "react";
import { ChartSpline } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";
import { buttonVariants } from "@/components/ui/button";
import { monthKey, utcIsoDate } from "@/features/home/dates";
import { LoadError } from "@/features/home/components/home-sections";
import {
  ExerciseProgress,
  MonthNav,
  MonthRecords,
  MonthSessions,
  ReportSummary,
  WeeklyConsistency,
} from "@/features/reports/components/report-sections";
import { addMonths, monthLabel } from "@/features/home/dates";
import {
  buildMonthReport,
  compareWithLast,
  FIRST_REPORT_MONTH,
  parseMonthParam,
} from "@/features/reports/logic";
import { getMonthWorkoutCount, getReportRecords, getReportSessions } from "@/features/reports/queries";
import { Skeleton } from "@/features/workouts/components/shared";
import { requireOnboardedProfile } from "@/lib/auth/session";

export const metadata = { title: "Progress" };

type Search = { month?: string };

async function Report({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const profile = await requireOnboardedProfile();
  // the server's UTC date decides which month is "current" and which weeks have finished (documented limit: it can
  // differ from the phone's date for a few hours around midnight)
  const today = utcIsoDate();
  const month = parseMonthParam(typeof sp.month === "string" ? sp.month : undefined, today);
  const prevMonth = addMonths(month, -1);
  const [sessions, rows, prevCount] = await Promise.all([
    getReportSessions(profile.id, month),
    getReportRecords(month),
    prevMonth >= FIRST_REPORT_MONTH ? getMonthWorkoutCount(profile.id, prevMonth) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-4">
      <MonthNav month={month} currentMonth={monthKey(today)} />
      {/* a failed load is said out loud: never a made-up zero */}
      {!sessions || !rows ? (
        <LoadError what="this month's report" />
      ) : (
        (() => {
          const report = buildMonthReport({ month, today, target: profile.weekly_target, sessions, rows });
          if (report.workouts === 0) {
            return (
              <EmptyState
                icon={<ChartSpline />}
                title="No workouts this month"
                body="Only completed workouts count. Finish a workout and this report fills in from your real weights."
              >
                <Link href="/workout" className={buttonVariants({ size: "md" })}>
                  Start a workout
                </Link>
              </EmptyState>
            );
          }
          return (
            <>
              <ReportSummary
                report={report}
                target={profile.weekly_target}
                comparison={compareWithLast(report.workouts, prevCount, monthLabel(prevMonth).split(" ")[0])}
              />
              <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
                <div className="space-y-4">
                  <WeeklyConsistency report={report} target={profile.weekly_target} />
                  <MonthRecords report={report} />
                </div>
                <div className="space-y-4">
                  <ExerciseProgress report={report} />
                  <MonthSessions report={report} />
                </div>
              </div>
            </>
          );
        })()
      )}
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/progress">) {
  return (
    <>
      <PageHeader title="Progress" eyebrow="Long-term strength" page="progress" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Report searchParams={searchParams as Promise<Search>} />
      </Suspense>
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
