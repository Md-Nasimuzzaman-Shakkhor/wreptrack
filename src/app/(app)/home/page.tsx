import { House } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";

export const metadata = { title: "Home" };

export default function Page() {
  return (
    <>
      <PageHeader title="Home" eyebrow="Your overview" page="home" />
      <EmptyState
        icon={<House />}
        title="Your dashboard is on its way"
        body="Your monthly calendar, weekly consistency and recent personal records appear here once workout logging is built."
      />
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
