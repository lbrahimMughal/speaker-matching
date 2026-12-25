"use client";

import { useState, type ReactNode } from "react";
import {
  AudioLines,
  FileText,
  Fingerprint,
  History,
  LayoutDashboard,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";
import { NavLink, type NavItem } from "./NavLink";
import { ThemeToggle } from "./ThemeToggle";
import { DemoModeBadge } from "./DemoModeBadge";
import { Separator } from "@/components/ui/separator";
import { APP_NAME } from "@/config/demo";

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, description: "Overview and activity" },
  { href: "/comparison", label: "Verification", icon: AudioLines, description: "Compare two recordings" },
  { href: "/identification", label: "Identification", icon: Fingerprint, description: "1:N candidate ranking" },
  { href: "/speakers", label: "Speakers", icon: Users, description: "Enrollment management" },
  { href: "/recordings", label: "Recordings", icon: AudioLines, description: "Recording inventory" },
  { href: "/history", label: "History", icon: History, description: "Analysis jobs" },
  { href: "/reports", label: "Reports", icon: FileText, description: "Exportable reports" },
  { href: "/settings", label: "Settings", icon: Settings, description: "Thresholds and model" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <span className="flex size-7 items-center justify-center rounded bg-primary text-primary-foreground">
            <Fingerprint className="size-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">{APP_NAME}</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
        <div className="border-t border-border p-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Deterministic demonstration prototype. No biometric model runs in this build.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur">
          <button
            type="button"
            className="rounded-md p-2 text-muted-foreground hover:bg-accent md:hidden"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
          <div className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
            {APP_NAME} · speaker verification, identification and enrollment
          </div>
          <DemoModeBadge />
          <ThemeToggle />
        </header>

        {mobileOpen ? (
          <nav
            aria-label="Mobile"
            className="flex gap-1 overflow-x-auto border-b border-border bg-card p-2 md:hidden"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.href} item={item} onNavigate={() => setMobileOpen(false)} />
            ))}
          </nav>
        ) : null}

        <main className="flex-1 px-4 py-6 md:px-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </main>

        <Separator />
        <footer className="px-4 py-4 text-[11px] text-muted-foreground md:px-8">
          Simulation only. Similarity scores are demonstration values, not identity probabilities.
        </footer>
      </div>
    </div>
  );
}
