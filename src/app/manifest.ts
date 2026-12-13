import type { MetadataRoute } from "next";

// Basic install metadata. Offline behaviour (service worker, draft sync) arrives in Phase 10.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WRepTrack — A Signature7 Tech Product",
    short_name: "WRepTrack",
    description: "Track every lift. Own every milestone.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08090B",
    theme_color: "#08090B",
    categories: ["fitness", "health", "sports"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
