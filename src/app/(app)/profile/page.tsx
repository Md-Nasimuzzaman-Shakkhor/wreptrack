import { UserRound } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";

export const metadata = { title: "Profile" };

export default function Page() {
  return (
    <>
      <PageHeader title="Profile" eyebrow="Your account" page="profile" />
      <EmptyState
        icon={<UserRound />}
        title="Profile comes with accounts"
        body="Your details, privacy controls, weekly goal and weight unit live here once sign-up is built."
      />
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
