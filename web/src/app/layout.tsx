import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Toaster } from "@/components/toast";
import { env } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: { default: "متاح | بيع واشترِ وبادل في كل سوريا مجانًا", template: "%s | متاح" },
  description: "متاح سوق الإعلانات المبوبة المجاني في سوريا: عقارات وسيارات وموبايلات وأجهزة كهربائية وأدوات، في كل المحافظات والمدن والقرى، ومن دون وسيط أو عمولة.",
  applicationName: "متاح",
  openGraph: { siteName: "متاح", locale: "ar_SY", type: "website" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: "متاح", capable: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#151c34" }],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("theme")?.value;
  return (
    <html lang="ar" dir="rtl" data-theme={theme === "dark" || theme === "light" ? theme : undefined}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
