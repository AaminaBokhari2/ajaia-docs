import "./globals.css";
import type { ReactNode } from "react";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";

const ui = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-ui" });
const doc = Newsreader({ subsets: ["latin"], variable: "--font-doc" });

export const metadata = { title: "Ajaia Docs", description: "Write, share and keep documents together" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${ui.variable} ${doc.variable} font-sans`}>{children}</body>
    </html>
  );
}
