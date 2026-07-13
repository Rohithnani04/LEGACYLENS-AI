import type { Metadata } from "next";
import "@carbon/styles/css/styles.css";
import "./globals.css";
import "../styles/responsive.css";

export const metadata: Metadata = {
  title: "LegacyLens AI - Mainframe Modernization",
  description: "AI-powered mainframe code analysis and modernization platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
