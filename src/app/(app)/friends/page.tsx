import { UsersRound } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app-shell/page-header";
import { SignatureTechLockup } from "@/components/brand/signature-tech";

export const metadata = { title: "Friends" };

export default function Page() {
  return (
    <>
      <PageHeader title="Friends" eyebrow="Your gym crew" page="friends" />
      <EmptyState
        icon={<UsersRound />}
        title="Friends arrive with accounts"
        body="Search by username, send requests and see who trained today once accounts exist."
      />
      <div className="mt-8 flex justify-center lg:hidden">
        <SignatureTechLockup />
      </div>
    </>
  );
}
