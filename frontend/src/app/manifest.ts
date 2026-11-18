import type { MetadataRoute } from "next";

/** Makes MindScope installable ("Add to Home Screen"). Icons live in public/icons. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MindScope: student well-being",
    short_name: "MindScope",
    description: "Check in on your well-being, track your mood, and find coping strategies and support.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f7fc",
    theme_color: "#1b2a57",
    categories: ["health", "education", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Log mood", url: "/mood", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Get help now", url: "/resources#helplines", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
