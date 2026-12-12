import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { AuthProvider } from "@/lib/context/AuthContext";
import { ThemeProvider } from "@/lib/context/ThemeContext";
import { ProgramProvider } from "@/components/consumer/ProgramProvider";
import { themeBootstrap } from "@/lib/theme";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ironsync.online"),
  title: {
    default: "IronSync | Workout Tracker & Training Log",
    template: "%s | IronSync",
  },
  description:
    "Choose exercises, log weights and reps, and keep your completed workouts in one place. Start training with your own IronSync account.",
  keywords: [
    "workout tracker",
    "workout log",
    "exercise tracker",
    "sets and reps",
    "workout history",
    "strength training",
    "IronSync",
  ],
  authors: [{ name: "IronSync" }],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "IronSync | Workout Tracker & Training Log",
    description:
      "Choose exercises, log weights and reps, and return to your saved workouts. Your training, in one place.",
    url: "https://www.ironsync.online",
    siteName: "IronSync",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "IronSync | Workout Tracker & Training Log",
    description:
      "Choose exercises, log weights and reps, and return to your saved workouts. Your training, in one place.",
  },
};

import { CapacitorProvider } from "@/components/mobile/CapacitorProvider";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F2F7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Capacitor injects safe-area CSS variables before React hydrates the root.
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} light`}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="font-sans antialiased bg-background text-primary min-h-screen flex flex-col relative">
        <ThemeProvider>
          <CapacitorProvider>
            <AuthProvider>
              <ProgramProvider>
                <SiteLayout>{children}</SiteLayout>
              </ProgramProvider>
            </AuthProvider>
          </CapacitorProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
