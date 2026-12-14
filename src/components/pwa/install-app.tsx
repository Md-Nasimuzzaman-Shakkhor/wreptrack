"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, Share, SquareCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  canInstall,
  isIosSafariLike,
  isStandalone,
  promptInstall,
  subscribeInstall,
  wasInstalledNow,
} from "./install";

const noSubscribe = () => () => {};

/** Install button on the Profile page: a real install prompt where the browser offers one, a how-to on iPhone, nothing otherwise. */
export function InstallApp() {
  const offer = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  const justInstalled = useSyncExternalStore(subscribeInstall, wasInstalledNow, () => false);
  const standalone = useSyncExternalStore(noSubscribe, isStandalone, () => false);
  const ios = useSyncExternalStore(noSubscribe, isIosSafariLike, () => false);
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

  if (ios)
    return (
      <div className="space-y-1 steel-panel p-4 text-sm text-steel">
        <p className="flex items-center gap-2 font-semibold text-platinum">
          <Share className="size-5 shrink-0" aria-hidden /> Install on iPhone or iPad
        </p>
        <p>
          In Safari, tap the Share button, then “Add to Home Screen”. WRepTrack then opens like a normal app.
        </p>
      </div>
    );

  return null;
}
