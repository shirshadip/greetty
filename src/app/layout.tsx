import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Fraunces, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { PwaRegister } from "@/components/pwa-register";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isClerkConfigured } from "@/lib/auth";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#6d28d9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "Greetty — Animated, Foldable Greeting Cards",
    template: "%s · Greetty",
  },
  description:
    "Design expressive, animated, foldable greeting cards in 2D, preview them opening in 3D, export print-ready PDFs or videos, and share privately or with a link.",
  appleWebApp: {
    capable: true,
    title: "Greetty",
    statusBarStyle: "default",
  },
};

function AppProviders({ children }: { children: React.ReactNode }) {
  const inner = (
    <TooltipProvider>
      <PwaRegister />
      {children}
      <Toaster />
    </TooltipProvider>
  );

  if (!isClerkConfigured()) {
    return inner;
  }

  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#E8506A",
          colorBackground: "#FFFFFF",
          colorForeground: "#1C1917",
          colorMutedForeground: "#6B635C",
          borderRadius: "0.75rem",
        },
      }}
    >
      {inner}
    </ClerkProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${fraunces.variable} ${geistMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased">
        <Suspense fallback={<div className="min-h-screen bg-background" />}>
          <AppProviders>{children}</AppProviders>
        </Suspense>
      </body>
    </html>
  );
}
