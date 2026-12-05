"use client";

import { Navbar } from "@/components/layout/navbar";
import { SkipLink, MAIN_ID } from "@/components/shared/skip-link";

/**
 * StudioShell — Amazon Seller Central style top navigation.
 * No left sidebar; Creator Studio navigation lives in the Navbar,
 * driven by the shared link lists in `@/lib/creator-nav`.
 */
export function StudioShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-portal="creator" className="min-h-screen bg-background text-foreground pt-16">
      <SkipLink />
      <Navbar />
      
      <div className="flex">
        <main id={MAIN_ID} tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}


