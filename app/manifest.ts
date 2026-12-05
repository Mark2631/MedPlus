import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Med+ — Connected Care",
    short_name: "Med+",
    description: "A connected care workspace for healthcare institutions and patients.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3f6fb",
    theme_color: "#10263f",
    icons: [
      { src: "/medplus-icon.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
      { src: "/medplus-icon.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any maskable" }
    ]
  };
}
