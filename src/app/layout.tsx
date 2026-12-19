import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cushion-mauve.vercel.app"),
  title: {
    default: "Cushion | Stock-Token Loan Protection Desk on Robinhood Chain",
    template: "%s | Cushion",
  },
  description:
    "Cushion watches loans backed by Robinhood Chain stock tokens and warns you early when a stock split, a paused price feed, or a weekend price drop puts them at risk. Powered by Quicknode.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Cushion",
    title: "Cushion | Stock-Token Loan Protection Desk on Robinhood Chain",
    description:
      "Cushion watches loans backed by Robinhood Chain stock tokens and warns you early when a stock split, a paused price feed, or a weekend price drop puts them at risk. Powered by Quicknode.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cushion | Stock-Token Loan Protection Desk on Robinhood Chain",
    description:
      "Cushion watches loans backed by Robinhood Chain stock tokens and warns you early when a stock split, a paused price feed, or a weekend price drop puts them at risk. Powered by Quicknode.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0D6B58",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${plexMono.variable}`}>
      <body className="min-h-screen bg-[var(--canvas)] font-sans text-[var(--ink)] antialiased selection:bg-[var(--pine-soft)] selection:text-[var(--pine)]">
        {children}
      </body>
    </html>
  );
}
