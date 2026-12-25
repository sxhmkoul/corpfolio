import type { Metadata } from "next";
import { inter } from "@/lib/fonts";
import { siteUrl } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Corpfolio: one link for your work", template: "%s" },
  description:
    "Fill in your profile once. Get a page at a short link, a free PDF résumé and a business card that opens in any browser. For job seekers and freelancers.",
  // The picture is opengraph-image.tsx. People's own pages replace all of this with their card.
  openGraph: { type: "website", siteName: "Corpfolio" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
