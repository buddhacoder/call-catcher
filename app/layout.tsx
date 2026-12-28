import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { branding } from "@/lib/branding";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: branding.fullProductName,
    template: `%s | ${branding.fullProductName}`,
  },
  description: branding.tagline,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
