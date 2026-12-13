import { Dumbbell } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";

export const metadata = { title: "Workout" };

export default function Page() {
  return (
    <>
      <PageHeader title="Workout" eyebrow="Today's session" page="workout" />
      <EmptyState
        icon={<Dumbbell />}
        title="Pick today's workout"
        body="Your workout split and illustrated exercise cards appear here once accounts and the exercise library are built."
      />
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
