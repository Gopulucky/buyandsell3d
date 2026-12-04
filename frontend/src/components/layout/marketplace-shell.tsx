"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { SkipLink, MAIN_ID } from "@/components/shared/skip-link";

/**
 * MarketplaceShell — light-first layout for customer-facing pages.
 * Paper background, top nav with search, footer visible.
 */
export function MarketplaceShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SkipLink />
      <Navbar />
      <main id={MAIN_ID} tabIndex={-1} className="flex-1 pt-16 focus:outline-none">{children}</main>
      <Footer />
    </div>
  );
}
