import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, MessageCircle, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { daysSince, formatDateTime, formatMoney } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { QuoteDecision } from "./quote-decision";

export const metadata: Metadata = { title: "Acompanhe sua revisão", robots: { index: false, follow: false } };

type PublicOrder = {
  number: number;
  status: OrderStatus;
  created_at: string;
  ready_at: string | null;
  shop: { name: string; whatsapp: string | null; address: string | null };
  vehicle: { brand: string | null; model: string; plate: string | null };
  customer_first_name: string;
  events: { status: OrderStatus; at: string }[];
  quote: { kind: string; description: string; quantity: number; unit_price: number }[];
  quote_decision: { decision: "aprovado" | "recusado"; at: string } | null;
};

export default async function AcompanharPage({ params }: PageProps<"/acompanhar/[token]">) {
  const { token } = await params;
  if (!/^[a-f0-9]{32}$/.test(token)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_order", { p_token: token });
  const order = data as PublicOrder | null;
  if (!order) notFound();

  const currentIdx = ORDER_STATUSES.indexOf(order.status);
  const eventAt = (s: OrderStatus) => order.events.filter((e) => e.status === s).at(-1)?.at;
  const total = order.quote.reduce((sum, q) => sum + q.quantity * q.unit_price, 0);

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-3 p-5">
      <header className="flex items-center gap-2 py-2">
        <span className="grid size-9 place-items-center rounded-full bg-primary text-white"><Zap className="size-5" /></span>
        <span className="font-medium">{order.shop.name}</span>
      </header>

      <div className="py-4">
        <p className="text-sm text-muted">Olá, {order.customer_first_name}. OS #{order.number}</p>
        <h1 className="text-4xl leading-tight">
          {[order.vehicle.brand, order.vehicle.model].filter(Boolean).join(" ")}
          <br />
          <span className="text-primary">{STATUS_LABEL[order.status].toLowerCase()}</span>
        </h1>
        {order.status === "pronto" && order.ready_at && (
          <p className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-sm">
            Pronto para retirada desde {formatDateTime(order.ready_at)} ({daysSince(order.ready_at)} dias).
          </p>
        )}
      </div>

      <Card>
        <ol className="flex flex-col">
          {ORDER_STATUSES.map((s, i) => {
            const done = i <= currentIdx;
            const at = eventAt(s);
            return (
              <li key={s} className="relative flex gap-4 pb-5 last:pb-0">
                {i < ORDER_STATUSES.length - 1 && (
                  <span className={cn("absolute top-7 left-[13px] h-[calc(100%-20px)] w-0.5", i < currentIdx ? "bg-primary" : "bg-line")} />
                )}
                <span className={cn("z-10 grid size-7 shrink-0 place-items-center rounded-full border-2", done ? "border-primary bg-primary text-white" : "border-line bg-surface")}>
                  {done && <Check className="size-4" />}
                </span>
                <div className="pt-0.5">
                  <p className={cn("text-[15px]", done ? "font-medium" : "text-muted")}>{STATUS_LABEL[s]}</p>
                  {at && done && <p className="text-xs text-muted">{formatDateTime(at)}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      {order.quote.length > 0 && (
        <Card>
          <h2 className="mb-3 text-xl">Orçamento</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {order.quote.map((q, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>{q.quantity}× {q.description}</span>
                <span>{formatMoney(q.quantity * q.unit_price)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-line pt-3 font-medium">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
          {order.quote_decision ? (
            <p className={cn("mt-3 rounded-xl px-4 py-3 text-sm", order.quote_decision.decision === "aprovado" ? "bg-primary-soft text-primary-strong" : "bg-danger-soft text-danger")}>
              Orçamento {order.quote_decision.decision} em {formatDateTime(order.quote_decision.at)}.
            </p>
          ) : order.status !== "entregue" ? (
            <QuoteDecision token={token} total={formatMoney(total)} />
          ) : null}
        </Card>
      )}

      {order.shop.whatsapp && (
        <a
          href={`https://wa.me/${order.shop.whatsapp.startsWith("55") ? order.shop.whatsapp : `55${order.shop.whatsapp}`}`}
          className="mt-2 flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-white"
        >
          <MessageCircle className="size-5" /> Falar com a oficina
        </a>
      )}
      {order.shop.address && <p className="text-center text-xs text-muted">{order.shop.address}</p>}
    </main>
  );
}
