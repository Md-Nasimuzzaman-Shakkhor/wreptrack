import Image from "next/image";
import { avatarUrl } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export function UserAvatar({
  path,
  name,
  className,
}: {
  path: string | null;
  name: string | null;
  className?: string;
}) {
  const url = avatarUrl(path);
  const initial = (name?.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-steel bg-carbon-raised font-heading text-base text-titanium",
        className,
      )}
    >
      {url ? (
        <Image src={url} alt="" fill sizes="96px" className="object-cover" />
      ) : (
        <span aria-hidden>{initial}</span>
      )}
    </span>
  );
}
