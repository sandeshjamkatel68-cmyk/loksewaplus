import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Loksewa Plus",
    short_name: "Loksewa Plus",
    description: "Bilingual Loksewa exam preparation platform",
    start_url: "/signin",
    display: "standalone",
    background_color: "#101b2d",
    theme_color: "#101b2d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
