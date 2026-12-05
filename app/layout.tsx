import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PI-THON <±> | Where Mathematics Meets Reality",
  description: "AI-powered interactive mathematics learning platform"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
