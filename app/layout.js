import { Inter_Tight } from "next/font/google";
import { site } from "./content";
import "./globals.css";

const font = Inter_Tight({ subsets: ["latin"], variable: "--font" });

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
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
