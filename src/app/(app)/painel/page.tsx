import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, ClipboardList, FileCheck2, Timer } from "lucide-react";
import { getCurrentShop } from "@/lib/shop";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { ORDER_STATUSES, STATUS_COLOR, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { daysSince, formatDateTime, isoDateInDays } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Painel" };

type OrderRow = {
  id: string;
  number: number;
  status: OrderStatus;
  created_at: string;
  ready_at: string | null;
  vehicles: { model: string; brand: string | null; plate: string | null; customers: { name: string } | null } | null;
};

export default async function PainelPage() {
  const { supabase, shop } = await getCurrentShop();

  const in30 = isoDateInDays(30);
  const [{ data: orders }, { count: reminders }] = await Promise.all([
    supabase
      .from("service_orders")
      .select("id, number, status, created_at, ready_at, vehicles(model, brand, plate, customers(name))")
      .eq("shop_id", shop.id)
      .neq("status", "entregue")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("service_reminders")
      .select("*", { count: "exact", head: true })
      .eq("shop_id", shop.id)
      .eq("status", "agendado")
      .lte("due_date", in30),
  ]);

  const open = (orders ?? []) as unknown as OrderRow[];
  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, open.filter((o) => o.status === s).length]));
  const ready = open.filter((o) => o.status === "pronto" && o.ready_at).sort((a, b) => a.ready_at!.localeCompare(b.ready_at!));

  const kpis = [
    { label: "OS abertas", value: open.length, icon: ClipboardList },
    { label: "Aguardando retirada", value: ready.length, icon: Timer },
    { label: "Em diagnóstico", value: byStatus.em_diagnostico ?? 0, icon: FileCheck2 },
    { label: "Revisões em 30 dias", value: reminders ?? 0, icon: CalendarClock },
  ];

  return (
    <>
      <PageHeader eyebrow={shop.name} title="Painel" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex flex-col gap-6">
            <Icon className="size-5 text-primary" />
            <div>
              <p className="text-4xl font-light">{value}</p>
              <p className="text-sm text-muted">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-xl">Oficina agora</h2>
          <div className="flex h-3 overflow-hidden rounded-full bg-bg">
            {ORDER_STATUSES.filter((s) => s !== "entregue").map((s) =>
              byStatus[s] ? (
                <div key={s} className={STATUS_COLOR[s]} style={{ width: `${(byStatus[s] / Math.max(open.length, 1)) * 100}%` }} />
              ) : null,
            )}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ORDER_STATUSES.filter((s) => s !== "entregue").map((s) => (
              <li key={s} className="flex items-center gap-2 text-sm">
                <span className={cn("size-2 rounded-full", STATUS_COLOR[s])} />
                <span className="text-muted">{STATUS_LABEL[s]}</span>
                <span className="ml-auto font-medium">{byStatus[s]}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-4 text-xl">Prontas para retirada</h2>
          {ready.length === 0 ? (
            <p className="text-sm text-muted">Nenhum veículo aguardando retirada.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {ready.slice(0, 6).map((o) => {
                const days = daysSince(o.ready_at!);
                return (
                  <li key={o.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">#{o.number} · {o.vehicles?.model}</span>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", days >= 7 ? "bg-accent-soft text-ink" : "bg-bg text-muted")}>
                      {days} {days === 1 ? "dia" : "dias"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-3 p-0">
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 className="text-xl">Ordens em andamento</h2>
          <Link href="/ordens" className="flex items-center gap-1 text-sm text-muted hover:text-ink">
            Ver todas <ArrowUpRight className="size-4" />
          </Link>
        </div>
        {open.length === 0 ? (
          <p className="px-5 pb-6 text-sm text-muted">Nenhuma OS aberta. Toque em “Nova OS” para registrar a primeira entrada.</p>
        ) : (
          <ul className="divide-y divide-line">
            {open.slice(0, 10).map((o) => (
              <li key={o.id}><Link href={`/ordens/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-bg">
                <span className="w-14 font-medium">#{o.number}</span>
                <span className="min-w-40 flex-1 truncate">
                  {[o.vehicles?.brand, o.vehicles?.model].filter(Boolean).join(" ")}
                  <span className="text-muted"> · {o.vehicles?.customers?.name}</span>
                </span>
                <span className="text-muted">{formatDateTime(o.created_at)}</span>
                <StatusBadge status={o.status} />
              </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
