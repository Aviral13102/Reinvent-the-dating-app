import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Common Table — Verified Offline-First Dating for Urban India",
  description:
    "Fewer matches, real dates, and a seat at the table. Weekly Gale–Shapley Drop, Date-First café booking, and 3+3 Group Tables.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
  openGraph: {
    title: "Common Table — Fewer matches. Real dates.",
    description:
      "Verified urban singles in Bengaluru. Weekly Gale–Shapley Drop, Date-First café booking, and balanced 3+3 Group Tables.",
    type: "website",
    locale: "en_IN",
    siteName: "Common Table",
    images: [
      {
        url: "/showcase/ananya-cafe.jpg",
        width: 1024,
        height: 1024,
        alt: "Common Table — Coffee-first dating in Bengaluru",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Common Table — Verified Offline-First Dating for Urban India",
    description:
      "Fewer matches, real dates, and a seat at the table. Built for young urban India.",
    images: ["/showcase/ananya-cafe.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#C85A32",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF7F2] text-[#1F1B18] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
