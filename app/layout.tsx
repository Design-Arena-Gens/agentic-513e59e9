import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import React from "react";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CLAT GK Content Agent",
  description: "Generate passages, MCQs and solutions for CLAT GK",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen">
          <header className="border-b border-slate-800/80 sticky top-0 z-20 backdrop-blur supports-[backdrop-filter]:bg-slate-900/40">
            <div className="container mx-auto px-4 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-100">
                <div className="h-7 w-7 rounded-md bg-primary" />
                <span className="font-semibold">CLAT GK Content Agent</span>
              </div>
              <div className="text-xs text-slate-400">v1.0</div>
            </div>
          </header>
          <main className="container mx-auto px-4 py-8 max-w-5xl">{children}</main>
          <footer className="border-t border-slate-800/80 py-6 text-center text-slate-500 text-sm">
            Built for fast authoring and reliable validation.
          </footer>
        </div>
      </body>
    </html>
  );
}
