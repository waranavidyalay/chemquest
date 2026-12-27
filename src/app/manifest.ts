import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ChemQuest — Element Universe",
    short_name: "ChemQuest",
    description:
      "An interactive, gamified chemistry learning universe. Explore 118 elements in 3D, build atoms, forge bonds, balance reactions, and duel the AI.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0f0e",
    theme_color: "#10b981",
    orientation: "portrait-primary",
    categories: ["education", "games"],
    icons: [
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
