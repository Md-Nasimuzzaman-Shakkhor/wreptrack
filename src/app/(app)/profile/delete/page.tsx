import { Suspense } from "react";
import { PageHeader } from "@/components/app-shell/page-header";
import { DeleteAccountForm } from "@/features/account/components/delete-account-form";
import { BackLink, Skeleton } from "@/features/workouts/components/shared";
import { requireOnboardedProfile } from "@/lib/auth/session";

export const metadata = { title: "Delete account" };

async function Content() {
  await requireOnboardedProfile();
  return (
    <div className="space-y-6">
      <section className="space-y-3 steel-panel p-5" aria-labelledby="what">
        <h2 id="what" className="label-caps">
          What happens
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-steel">
          <li>Your account, profile picture and sign-in are deleted.</li>
          <li>Every workout, weight record, routine and custom exercise you made is deleted.</li>
          <li>Your friendships and requests are removed; friends no longer see you.</li>
          <li>
            <span className="text-platinum">This cannot be undone.</span> If you only want a break, just log
            out.
          </li>
        </ul>
      </section>
      <DeleteAccountForm />
    </div>
  );
}

export default function DeleteAccountPage() {
  return (
    <>
      <BackLink href="/profile">Profile</BackLink>
      <PageHeader title="Delete account" eyebrow="This is permanent" page="profile" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </>
  );
}
