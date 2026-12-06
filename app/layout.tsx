import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PI-THON <±> | Where Mathematics Meets Reality",
  description: "Interactive calculus learning with graphs, games, real-world experiments, and a local math coach."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
