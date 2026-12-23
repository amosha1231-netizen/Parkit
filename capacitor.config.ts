import type { CapacitorConfig } from "@capacitor/cli";

// The iOS and Android apps are native shells around the live Parkit site.
// The site keeps running on Vercel (server actions, login, Supabase), and every
// deploy reaches app users at once without a new store release.
// Set PARKIT_APP_URL to the production address before `npx cap sync`.
const appUrl = process.env.PARKIT_APP_URL?.replace(/\/$/, "");

const config: CapacitorConfig = {
  appId: "com.parkit.telaviv",
  appName: "Parkit",
  // Bundled fallback pages: shown when PARKIT_APP_URL is missing or the phone is offline.
  webDir: "mobile/www",
  server: appUrl
    ? {
        url: appUrl,
        errorPath: "offline.html",
        // Keep login and Supabase calls inside the app instead of bouncing to the browser.
        allowNavigation: [new URL(appUrl).host, "*.supabase.co"],
      }
    : undefined,
  ios: { contentInset: "automatic" },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 800, backgroundColor: "#1d4fd8", showSpinner: false },
    StatusBar: { style: "LIGHT", backgroundColor: "#1d4fd8", overlaysWebView: false },
  },
};

export default config;
