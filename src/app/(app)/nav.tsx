"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bike, ClipboardList, LayoutDashboard, Settings } from "lucide-react";
import { cn } from "@/lib/cn";

export const NAV = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/ordens", label: "Ordens", icon: ClipboardList },
  { href: "/veiculos", label: "Veículos", icon: Bike },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active ? "bg-white/10 text-white" : "text-white/55 hover:text-white",
            )}
          >
            <Icon className={cn("size-5", active && "text-primary")} />
            <span className="hidden xl:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link key={href} href={href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px]", active ? "text-ink" : "text-muted")}>
            <Icon className={cn("size-5", active && "text-primary")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
