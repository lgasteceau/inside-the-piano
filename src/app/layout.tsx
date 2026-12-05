import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inside the Piano — Laboratoire mécanique",
  description: "Explorez en 3D la mécanique du piano à queue et du piano droit, du geste à la vibration.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr" className={`${GeistSans.variable} ${GeistMono.variable}`}><body>{children}</body></html>;
}
