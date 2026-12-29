import { Inter_Tight } from "next/font/google";
import localFont from "next/font/local";
import { site } from "./content";
import "./globals.css";

const font = Inter_Tight({ subsets: ["latin"], variable: "--font" });
// The same letters with printed edges built in, for browsers that skip the SVG ink filters (see globals.css).
const rough = localFont({
  src: [
    { path: "./fonts/ink-tight-text.woff2", weight: "640" },
    { path: "./fonts/ink-tight-title.woff2", weight: "740" },
  ],
  variable: "--font-rough",
  preload: false, // only fetched where it is used
  adjustFontFallback: false,
});

const title = `${site.name} | ${site.role}`;

export const metadata = {
  metadataBase: new URL(site.url),
  title,
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { title, description: site.description, url: "/", type: "website", images: ["/media/og.jpg"] },
  twitter: { card: "summary_large_image" },
};

export const viewport = { themeColor: "#000000" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${font.variable} ${rough.variable}`}>
      <body>{children}</body>
    </html>
  );
}
