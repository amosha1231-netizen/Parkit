import type { MetadataRoute } from "next";

// Lets drivers add Parkit to the home screen and open it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Parkit · חניות פרטיות לפי שעה",
    short_name: "Parkit",
    description: "מצאו חניה פרטית בתל אביב, או השכירו את החניה שלכם בשעות שהיא ריקה.",
    lang: "he",
    dir: "rtl",
    start_url: "/",
    display: "standalone",
    background_color: "#eef1f5",
    theme_color: "#1d4fd8",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
