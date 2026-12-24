import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "متاح | سوق سوريا المجاني", short_name: "متاح", description: "بيع واشترِ وبادل في كل سوريا مجانًا", lang: "ar", dir: "rtl", start_url: "/", display: "standalone",
    background_color: "#ffffff", theme_color: "#1F3FBC", icons: [{ src: "/app-icon.png", sizes: "1024x1024", type: "image/png" }, { src: "/mark.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
