import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { getCurrentShop } from "@/lib/shop";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { buttonClass } from "@/components/ui/button";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { daysSince, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Ordens" };

type Row = {
  id: string;
  number: number;
  status: OrderStatus;
  created_at: string;
  ready_at: string | null;
  vehicles: { brand: string | null; model: string; serial_number: string | null; plate: string | null; customers: { name: string } | null } | null;
};

export default async function OrdensPage({ searchParams }: PageProps<"/ordens">) {
  const { status, q } = await searchParams;
  const filter = ORDER_STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : null;
  const number = typeof q === "string" && /^\d+$/.test(q.trim()) ? Number(q.trim()) : null;
  const { supabase, shop } = await getCurrentShop();

  let query = supabase
    .from("service_orders")
    .select("id, number, status, created_at, ready_at, vehicles(brand, model, serial_number, plate, customers(name))")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (filter) query = query.eq("status", filter);
  else query = query.neq("status", "entregue");
  if (number) query = query.eq("number", number);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  const tabs: { key: OrderStatus | null; label: string }[] = [{ key: null, label: "Em aberto" }, ...ORDER_STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s] }))];

  return (
    <>
      <PageHeader eyebrow="Oficina" title="Ordens de serviço" action={<Link href="/veiculos?para=os" className={buttonClass("primary")}><Plus className="size-4" /> Nova OS</Link>} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.key ? `/ordens?status=${t.key}` : "/ordens"}
            className={cn("rounded-full border px-4 py-2 text-sm", filter === t.key ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink")}
          >
            {t.label}
          </Link>
        ))}
        <form className="ml-auto">
          {filter && <input type="hidden" name="status" value={filter} />}
          <input name="q" inputMode="numeric" placeholder="Nº da OS" defaultValue={typeof q === "string" ? q : ""} className="h-10 w-32 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-primary" />
        </form>
      </div>

      <Card className="p-0">
        {rows.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted">Nenhuma OS encontrada.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((o) => (
              <li key={o.id}>
                <Link href={`/ordens/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-bg">
                  <span className="w-14 font-medium">#{o.number}</span>
                  <span className="min-w-40 flex-1 truncate">
                    {[o.vehicles?.brand, o.vehicles?.model].filter(Boolean).join(" ")}
                    <span className="text-muted"> · {o.vehicles?.customers?.name}</span>
                  </span>
                  {o.status === "pronto" && o.ready_at && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs">{daysSince(o.ready_at)} dias p/ retirar</span>}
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
