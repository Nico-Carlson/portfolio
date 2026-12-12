import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nico Carlson — Software Developer & IT Systems Administrator",
  description: "Portfolio of Nico Carlson: projects, experience and technical stack.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
