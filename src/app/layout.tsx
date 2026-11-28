import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "VidyaMind AI — CBSE Class 5–12 Mastery & Assessment Platform",
  description:
    "AI-powered CBSE & NCERT interactive learning, NEP 2020 case studies, step-marking grading, and 1-click student progress reports.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-white text-[#111111]">{children}</body>
    </html>
  );
}
