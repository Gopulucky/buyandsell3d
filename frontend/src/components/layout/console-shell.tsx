"use client";

import { Navbar } from "@/components/layout/navbar";
import { Sidebar, type SidebarLink } from "@/components/layout/sidebar";
import { SkipLink, MAIN_ID } from "@/components/shared/skip-link";
import {
  Printer,
  Settings,
} from "lucide-react";

const consoleLinks: SidebarLink[] = [
  { href: "/partner", label: "Job Queue", icon: Printer },
  { href: "/partner/settings", label: "Settings", icon: Settings },
];

/**
 * ConsoleShell — Print Partner Console layout.
 * Sidebar + top nav, no footer. Teal identity (data-portal="partner" in globals.css);
 * green appears only as success status. The shell stays on the shared
 * light/dark token system, no forced-dark background.
 */
export function ConsoleShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-portal="partner" className="min-h-screen bg-background text-foreground pt-16">
      <SkipLink />
      <Navbar />
      <div className="flex">
        <div className="hidden md:block">
          <Sidebar links={consoleLinks} />
        </div>
        <main id={MAIN_ID} tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
