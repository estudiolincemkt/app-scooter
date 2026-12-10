"use client";

import { useTransition } from "react";
import { ORDER_STATUSES, STATUS_COLOR, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { cn } from "@/lib/cn";
import { setOrderStatus } from "../actions";

export function StatusControl({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [pending, start] = useTransition();
  const current = ORDER_STATUSES.indexOf(status);
  return (
    <div className={cn("grid grid-cols-5 gap-1.5", pending && "opacity-60")}>
      {ORDER_STATUSES.map((s, i) => (
        <button
          key={s}
          type="button"
          disabled={pending || s === status || s === "entregue"}
          title={s === "entregue" && s !== status ? "Use “Confirmar retirada” no fim da página" : undefined}
          onClick={() => start(() => setOrderStatus(orderId, s))}
          className={cn(
            "flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-xs transition-colors md:text-sm",
            s === status ? "border-ink bg-ink text-white" : i < current ? "border-line bg-bg text-muted" : "border-line bg-surface hover:border-ink",
          )}
        >
          <span className={cn("size-2.5 rounded-full", STATUS_COLOR[s], s === "entregue" && s === status && "bg-white")} />
          {STATUS_LABEL[s]}
        </button>
      ))}
    </div>
  );
}
