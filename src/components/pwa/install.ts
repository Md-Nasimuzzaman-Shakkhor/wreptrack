"use client";

// Captures the browser's "install this app" offer so a button on the Profile page can use it later.
// (Chrome and Edge fire `beforeinstallprompt` once, early; iPhone Safari has no such event and needs a hint.)

type InstallOffer = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let offer: InstallOffer | null = null;
let installed = false;
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function startInstallCapture() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep the offer for our own button
    offer = e as InstallOffer;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    installed = true;
    emit();
  });
}

export const subscribeInstall = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
export const canInstall = () => offer !== null;
export const wasInstalledNow = () => installed;

export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!offer) return "unavailable";
  const current = offer;
  offer = null; // an offer can be used once
  emit();
  await current.prompt();
  return (await current.userChoice).outcome;
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

export function isIosSafariLike(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(ua) || iPadOs;
}
