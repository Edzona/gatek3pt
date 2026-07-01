import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import Providers from "@/components/providers/Providers";
import NavBar from "@/components/layout/NavBar";
import BackendStatus from "@/components/layout/BackendStatus";

export const metadata: Metadata = {
  title: "gatek3pt - Discover Clothing Stores",
  description:
    "Discover, review, and rank clothing stores near you. Built for fashion enthusiasts.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "gatek3pt",
  },
};

export const viewport: Viewport = {
  themeColor: "#6366f1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans">
        <BackendStatus />
        <Providers>
          <Suspense fallback={null}>
            <NavBar />
          </Suspense>
          {children}
        </Providers>
      </body>
    </html>
  );
}
