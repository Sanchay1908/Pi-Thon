import type { Metadata } from "next";
import { Lilita_One, Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const displayFont = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "PI-THON <±> | Where Mathematics Meets Reality",
  description: "Interactive calculus learning with graphs, games, real-world experiments, and a local math coach."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${nunito.variable} ${displayFont.variable}`}>{children}</body></html>;
}
