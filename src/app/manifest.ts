import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Greetty — Animated, Foldable Greeting Cards",
    short_name: "Greetty",
    description:
      "Design animated, foldable greeting cards in 2D, preview in 3D, export locally, and share privately.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#6d28d9",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
