import { ChartSpline } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";

export const metadata = { title: "Progress" };

export default function Page() {
  return (
    <>
      <PageHeader title="Progress" eyebrow="Long-term strength" page="progress" />
      <EmptyState
        icon={<ChartSpline />}
        title="No history yet"
        body="Exercise graphs and monthly reports will be built from your real completed sessions, never placeholder data."
      />
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
