import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";

import "./globals.css";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL("https://mirenta.ai"),
  title: {
    default: "Mirenta",
    template: "%s · Mirenta",
  },
  description:
    "Mirenta runs autonomous AI agents that reactivate overdue veterinary patients over text and phone, on a pay-per-kept-appointment model.",
  openGraph: {
    siteName: "Mirenta",
    images: [{ url: "/cover.png", width: 916, height: 480 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: ["/cover.png"],
  },
};

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fontMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        inter.variable,
      )}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
