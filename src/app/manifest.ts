import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "App Scooter · OS digital",
    short_name: "App Scooter",
    description: "Ordem de serviço digital para oficinas de mobilidade elétrica.",
    start_url: "/painel",
    display: "standalone",
    background_color: "#f7f8fa",
    theme_color: "#0b0f14",
    lang: "pt-BR",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
