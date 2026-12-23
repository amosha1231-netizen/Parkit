import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Assistant, Secular_One } from "next/font/google";
import { repo } from "@/lib/repo";
import { signOut } from "./actions";
import { Nav } from "@/components/Nav";
import "./globals.css";

const body = Assistant({ variable: "--font-body", subsets: ["hebrew", "latin"] });
const display = Secular_One({ variable: "--font-display", weight: "400", subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: "Parkit · חניות פרטיות לפי שעה",
  description: "השכירו את החניה שלכם בשעות שהיא ריקה, או מצאו חניה פרטית בתל אביב.",
  appleWebApp: { capable: true, title: "Parkit", statusBarStyle: "default" },
  openGraph: {
    title: "Parkit · חניות פרטיות לפי שעה",
    description: "השכירו את החניה שלכם בשעות שהיא ריקה, או מצאו חניה פרטית בתל אביב.",
    locale: "he_IL",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1d4fd8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f141b" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await repo.currentUser();
  return (
    <html lang="he" dir="rtl">
      <body className={`${body.variable} ${display.variable}`}>
        <div className="wrap">
          <header className="topbar">
            <Link href="/" className="brand">
              <div className="logo">P</div>
              <span>Parkit</span>
            </Link>
            {repo.mode === "demo" ? (
              <span className="meta">מצב הדגמה · הנתונים מתאפסים בכל הפעלה</span>
            ) : user ? (
              <form action={signOut}>
                <Link className="meta" href="/account">{user.email}</Link>
                <span className="meta"> · </span>
                <button className="ghost" type="submit">התנתקות</button>
              </form>
            ) : (
              <Link className="ghost" href="/login">כניסה</Link>
            )}
          </header>
          <div className="curb" aria-hidden="true" />
          <Nav />
          {children}
          <footer className="footer">
            <Link href="/privacy">מדיניות פרטיות</Link>
            {user && <Link href="/account">החשבון שלי</Link>}
          </footer>
        </div>
      </body>
    </html>
  );
}
