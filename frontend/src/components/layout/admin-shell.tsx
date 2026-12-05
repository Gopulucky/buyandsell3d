"use client";

import { Navbar } from "@/components/layout/navbar";
import { Sidebar, type SidebarLink } from "@/components/layout/sidebar";
import { SkipLink, MAIN_ID } from "@/components/shared/skip-link";
import {
  ShieldAlert,
  Users,
  Package,
  ShoppingCart,
  Undo2,
  ShieldCheck,
  Settings,
  ListChecks,
  Filter,
  Target,
} from "lucide-react";

const adminLinks: SidebarLink[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: ShieldAlert },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/returns", label: "Returns", icon: Undo2 },
  { href: "/admin/trust-safety", label: "Trust & Safety", icon: ShieldCheck },
  { href: "/admin/waitlist", label: "Waitlist", icon: ListChecks },
  { href: "/admin/funnel", label: "Funnel", icon: Filter },
  { href: "/admin/audience", label: "Audience", icon: Target },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

/**
 * AdminShell — Admin Panel layout.
 * Ink identity: the sidebar is an ink band, the page is ash. Red, amber
 * and green appear only as status.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-portal="admin" className="min-h-screen bg-background text-foreground pt-16">
      <SkipLink />
      <Navbar />
      <div className="flex">
        <div className="hidden md:block">
          <Sidebar links={adminLinks} band />
        </div>
        <main id={MAIN_ID} tabIndex={-1} className="flex-1 min-w-0 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
