import Link from "next/link";
import { Check, UserMinus, UserPlus, X } from "lucide-react";
import { UserAvatar } from "@/components/app-shell/user-avatar";
import { Button } from "@/components/ui/button";
import { removeFriend, respondToRequest, sendFriendRequest } from "../actions";
import type { OverviewEntry, Person } from "../rows";

const panel = "steel-panel p-4";
export const sectionHeading = "font-heading text-2xl tracking-[0.06em] text-platinum uppercase";

/** One person: photo, name, @username, and whatever buttons belong to them. The name links to their profile. */
export function PersonRow({
  person,
  note,
  children,
}: {
  person: Pick<Person, "id" | "username" | "displayName" | "avatarPath">;
  note?: string;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
      <Link
        href={`/friends/${person.id}`}
        className="flex min-h-11 min-w-0 flex-1 basis-40 items-center gap-3 rounded-sm hover:text-platinum"
      >
        <UserAvatar path={person.avatarPath} name={person.displayName} className="size-11 text-xl" />
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold text-platinum">{person.displayName}</span>
          <span className="block truncate text-sm text-steel">
            @{person.username}
            {note ? ` · ${note}` : ""}
          </span>
        </span>
      </Link>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </li>
  );
}

function Hidden({ name, value }: { name: string; value: string }) {
  return <input type="hidden" name={name} value={value} />;
}

export function AddButton({ userId, returnTo }: { userId: string; returnTo: string }) {
  return (
    <form action={sendFriendRequest}>
      <Hidden name="userId" value={userId} />
      <Hidden name="returnTo" value={returnTo} />
      <Button type="submit" variant="outline" size="md">
        <UserPlus aria-hidden /> Add
      </Button>
    </form>
  );
}

export function CancelButton({
  userId,
  returnTo,
  label = "Cancel request",
}: {
  userId: string;
  returnTo: string;
  label?: string;
}) {
  return (
    <form action={removeFriend}>
      <Hidden name="userId" value={userId} />
      <Hidden name="returnTo" value={returnTo} />
      <Button type="submit" variant="outline" size="md">
        <X aria-hidden /> {label}
      </Button>
    </form>
  );
}

export function AnswerButtons({ requestId, returnTo }: { requestId: string; returnTo: string }) {
  return (
    <form action={respondToRequest} className="flex items-center gap-2">
      <Hidden name="requestId" value={requestId} />
      <Hidden name="returnTo" value={returnTo} />
      <Button type="submit" name="answer" value="accept" size="md">
        <Check aria-hidden /> Accept
      </Button>
      <Button type="submit" name="answer" value="decline" variant="outline" size="md">
        Decline
      </Button>
    </form>
  );
}

export function UnfriendButton({ userId, returnTo }: { userId: string; returnTo: string }) {
  return (
    <form action={removeFriend}>
      <Hidden name="userId" value={userId} />
      <Hidden name="returnTo" value={returnTo} />
      <Button type="submit" variant="outline" size="md">
        <UserMinus aria-hidden /> Remove friend
      </Button>
    </form>
  );
}

/** The right button for how I am connected to someone (used in search results and gym lists). */
export function RelationAction({ person, returnTo }: { person: Person; returnTo: string }) {
  if (person.relation === "friends") return <span className="px-2 text-sm text-titanium">✓ Friends</span>;
  if (person.relation === "sent") return <span className="px-2 text-sm text-steel">Request sent</span>;
  if (person.relation === "received")
    return (
      <Link href={`/friends/${person.id}`} className="px-2 text-sm text-titanium underline">
        Answer request
      </Link>
    );
  return <AddButton userId={person.id} returnTo={returnTo} />;
}

export function PeopleList({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      {title && <h2 className={sectionHeading}>{title}</h2>}
      <ul className={`${panel} divide-y divide-gunmetal/60`}>{children}</ul>
    </section>
  );
}

export function RequestsSection({ entries, returnTo }: { entries: OverviewEntry[]; returnTo: string }) {
  const incoming = entries.filter((e) => e.state === "incoming");
  const outgoing = entries.filter((e) => e.state === "outgoing");
  if (incoming.length === 0 && outgoing.length === 0) return null;
  return (
    <div className="space-y-6">
      {incoming.length > 0 && (
        <PeopleList title={`Wants to train with you · ${incoming.length}`}>
          {incoming.map((e) => (
            <PersonRow key={e.requestId} person={e.person}>
              <AnswerButtons requestId={e.requestId} returnTo={returnTo} />
            </PersonRow>
          ))}
        </PeopleList>
      )}
      {outgoing.length > 0 && (
        <PeopleList title={`Waiting for an answer · ${outgoing.length}`}>
          {outgoing.map((e) => (
            <PersonRow key={e.requestId} person={e.person}>
              <CancelButton userId={e.person.id} returnTo={returnTo} label="Cancel" />
            </PersonRow>
          ))}
        </PeopleList>
      )}
    </div>
  );
}

export function FriendsListSection({ entries }: { entries: OverviewEntry[] }) {
  const friends = entries.filter((e) => e.state === "friend");
  return (
    <PeopleList title={`Your friends${friends.length ? ` · ${friends.length}` : ""}`}>
      {friends.length === 0 ? (
        <li className="py-2 text-sm text-steel">
          No friends yet. Search for a username or a WRepCheck ID above and send your first request.
        </li>
      ) : (
        friends.map((e) => <PersonRow key={e.requestId} person={e.person} />)
      )}
    </PeopleList>
  );
}
