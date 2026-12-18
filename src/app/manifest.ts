import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Personal Growth OS",
    short_name: "Growth OS",
    description:
      "Plan deliberately, act consistently, understand progress, and improve intelligently.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#1e4e55",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
