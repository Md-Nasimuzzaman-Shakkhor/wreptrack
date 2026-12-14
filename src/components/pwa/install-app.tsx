"use client";

import { useState, useSyncExternalStore } from "react";
import { Copy, Download, ExternalLink, Share, SquareCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { detectBrowser, type BrowserKind } from "./browser";
import { canInstall, isStandalone, promptInstall, subscribeInstall, wasInstalledNow } from "./install";

const noSubscribe = () => () => {};

function currentBrowser(): BrowserKind {
  return detectBrowser(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
}

/** Copies the app's address so it can be pasted into a real browser. */
function CopyLink() {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${window.location.origin}/home`);
            setState("done");
          } catch {
            setState("failed");
          }
        }}
      >
        <Copy aria-hidden /> Copy link
      </Button>
      <p role="status" aria-live="polite" className="text-xs text-steel">
        {state === "done" && "Link copied. Paste it into Safari or Chrome."}
        {state === "failed" && `Copy this address by hand: ${window.location.origin}/home`}
      </p>
    </div>
  );
}

const panel = "steel-panel space-y-2 p-4 text-sm text-steel";
const title = "flex items-center gap-2 font-semibold text-platinum";

/**
 * Install card on the Profile page. It checks which browser is open and shows the steps that really work there:
 * a real install button where the browser offers one (Android Chrome, desktop), the Share → Add to Home Screen
 * steps on iPhone, and "open this in your browser first" inside the built-in browser of another app.
 */
export function InstallApp() {
  const offer = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  const justInstalled = useSyncExternalStore(subscribeInstall, wasInstalledNow, () => false);
  const standalone = useSyncExternalStore(noSubscribe, isStandalone, () => false);
  const kind = useSyncExternalStore<BrowserKind>(noSubscribe, currentBrowser, () => "other");
  const [declined, setDeclined] = useState(false);

  if (standalone || justInstalled)
    return (
      <p className="flex items-center gap-2 steel-panel p-4 text-sm text-titanium">
        <SquareCheck className="size-5 shrink-0" aria-hidden /> WRepTrack is installed on this device.
      </p>
    );

  if (offer)
    return (
      <div className="space-y-2">
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={async () => setDeclined((await promptInstall()) === "dismissed")}
        >
          <Download aria-hidden /> Install WRepTrack
        </Button>
        {declined && (
          <p className="text-xs text-steel">
            No problem. You can install it later from this page or your browser menu.
          </p>
        )}
      </div>
    );

  if (kind === "in-app")
    return (
      <div className={panel}>
        <p className={title}>
          <ExternalLink className="size-5 shrink-0" aria-hidden /> Open WRepTrack in your browser to install
        </p>
        <p>
          You are inside another app&apos;s built-in browser (for example WhatsApp, Messenger or Instagram).
          It cannot install apps. Tap its menu (⋯ or the Share icon) and choose{" "}
          <strong>Open in Safari</strong> on iPhone or <strong>Open in Chrome</strong> on Android, or copy the
          link and paste it there.
        </p>
        <CopyLink />
      </div>
    );

  if (kind === "ios-safari")
    return (
      <div className={panel}>
        <p className={title}>
          <Share className="size-5 shrink-0" aria-hidden /> Install on iPhone or iPad
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Tap the <strong>Share</strong> button (the square with an arrow) at the bottom of Safari.
          </li>
          <li>
            Scroll down and tap <strong>Add to Home Screen</strong>. If you cannot see it, tap{" "}
            <strong>Edit Actions</strong> at the bottom of the list and add it.
          </li>
          <li>
            Tap <strong>Add</strong>. WRepTrack then opens from your home screen like a normal app.
          </li>
        </ol>
        <p className="text-xs">
          There is no Install button on iPhone: Apple only allows it from the Share menu.
        </p>
      </div>
    );

  if (kind === "ios-other")
    return (
      <div className={panel}>
        <p className={title}>
          <Share className="size-5 shrink-0" aria-hidden /> Install on iPhone or iPad
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Tap the <strong>Share</strong> button in this browser (next to the address bar, or in its ⋯ menu).
          </li>
          <li>
            Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
          </li>
        </ol>
        <p className="text-xs">
          This needs iOS 16.4 or newer. If you do not see it, open this page in <strong>Safari</strong>{" "}
          instead: copy the link below and paste it there.
        </p>
        <CopyLink />
      </div>
    );

  return null;
}
