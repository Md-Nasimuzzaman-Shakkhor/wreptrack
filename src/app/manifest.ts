import type { MetadataRoute } from "next";

// Install metadata. The service worker (public/sw.js) and the offline weight queue (src/features/offline) are Phase 10.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/home",
    name: "WRepTrack — A Signature7 Tech Product",
    short_name: "WRepTrack",
    description: "Track every lift. Own every milestone.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08090B",
    theme_color: "#08090B",
    lang: "en",
    categories: ["fitness", "health", "sports"],
    shortcuts: [
      {
        name: "Start workout",
        short_name: "Workout",
        url: "/workout",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "My progress",
        short_name: "Progress",
        url: "/progress",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
