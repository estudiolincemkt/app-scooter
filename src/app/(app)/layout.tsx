import Link from "next/link";
import { LogOut, Plus, Zap } from "lucide-react";
import { getCurrentShop } from "@/lib/shop";
import { buttonClass } from "@/components/ui/button";
import { BottomNav, SideNav } from "./nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { shop, email } = await getCurrentShop();

  return (
    <div className="min-h-dvh md:pl-20 xl:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col justify-between bg-ink p-4 md:flex xl:w-60">
        <div className="flex flex-col gap-8">
          <Link href="/painel" className="flex items-center gap-2 px-1 text-white">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary"><Zap className="size-5" /></span>
            <span className="hidden truncate xl:inline">{shop.name}</span>
          </Link>
          <SideNav />
        </div>
        <form action="/auth/sair" method="post">
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/55 hover:text-white" title="Sair">
            <LogOut className="size-5" />
            <span className="hidden truncate xl:inline">{email || "Sair"}</span>
          </button>
        </form>
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/90 px-5 py-3 backdrop-blur md:px-8">
        <span className="truncate text-sm text-muted md:hidden">{shop.name}</span>
        <span className="hidden text-sm text-muted md:inline">Ordem de serviço digital</span>
        <Link href="/veiculos?para=os" className={buttonClass("dark", "h-10 px-4 text-sm")}>
          <Plus className="size-4" /> Nova OS
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-5 pt-6 pb-28 md:px-8 md:pb-12">{children}</main>
      <BottomNav />
    </div>
  );
}
