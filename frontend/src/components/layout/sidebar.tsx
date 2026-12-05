"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PanelLeftClose, PanelLeft, type LucideIcon } from "lucide-react";

export interface SidebarLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface SidebarProps {
  links: SidebarLink[];
  /** Render the rail as an ink band (admin), using the night scale whatever the page mode. */
  band?: boolean;
}

/**
 * Collapsible sidebar for the Print Partner Console and Admin.
 * 72px collapsed / 240px expanded per spec.
 *
 * The active item takes the portal accent (creator plum, partner teal, admin ink) through
 * the primary tokens that globals.css re-points per data-portal. Status colours are never nav identity.
 */
const ACTIVE_CLASS = "bg-primary-surface text-primary-ink";

export function Sidebar({ links, band = false }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const activeClass = ACTIVE_CLASS;
  // The longest matching href is the active one, so /partner is not also lit on /partner/settings.
  const activeHref = links
    .filter((l) => pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside
      className={cn(
        "sticky top-16 h-[calc(100vh-4rem)] z-40 flex flex-col border-r border-border transition-all duration-200",
        band ? "theme-ink" : "bg-card",
        collapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      {/* Navigation links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isActive = link.href === activeHref;

          const linkContent = (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150",
                collapsed ? "justify-center px-3 py-3" : "px-3 py-2.5",
                isActive
                  ? activeClass
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <link.icon size={20} className="shrink-0" />
              {!collapsed && <span>{link.label}</span>}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={link.href} delayDuration={0}>
                <TooltipTrigger asChild>
                  {linkContent}
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  {link.label}
                </TooltipContent>
              </Tooltip>
            );
          }

          return linkContent;
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="px-3 py-3 border-t border-border">
        <Button
          variant="ghost"
          size="sm"
          className={cn("w-full", collapsed ? "justify-center" : "justify-start")}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? (
            <PanelLeft size={18} />
          ) : (
            <>
              <PanelLeftClose size={18} />
              <span className="ml-2">Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}

/**
 * Wrapper that accounts for sidebar width in the main content area.
 */
export function SidebarLayout({
  children,
  collapsed,
}: {
  children: React.ReactNode;
  collapsed?: boolean;
}) {
  return (
    <div
      className={cn(
        "transition-all duration-200",
        collapsed ? "ml-[72px]" : "ml-[240px]"
      )}
    >
      {children}
    </div>
  );
}
