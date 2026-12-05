import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PI-THON <±> | Where Mathematics Meets Reality",
  description: "Interactive calculus learning with differentiation, graphing, and real-world simulations."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
