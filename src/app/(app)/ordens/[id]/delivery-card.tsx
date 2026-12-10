"use client";

import { useActionState, useTransition } from "react";
import { FileDown, PackageCheck, RefreshCw } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { formatDateTime } from "@/lib/format";
import { deliverOrder, regeneratePdf } from "../actions";

export function DeliveryCard({
  orderId,
  deliveredAt,
  defaultDate,
  defaultKm,
  reminder,
}: {
  orderId: string;
  deliveredAt: string | null;
  defaultDate: string;
  defaultKm: number | null;
  reminder: { due_date: string | null; due_km: number | null } | null;
}) {
  const [state, action, pending] = useActionState(deliverOrder, null);
  const [busy, start] = useTransition();

  if (deliveredAt) {
    return (
      <Card className="flex flex-col gap-3">
        <h2 className="text-xl">Entrega</h2>
        <p className="text-sm">Entregue em {formatDateTime(deliveredAt)}.</p>
        {reminder && (reminder.due_date || reminder.due_km) && (
          <p className="text-sm text-muted">
            Próxima revisão:{" "}
            {[reminder.due_date && new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(reminder.due_date)), reminder.due_km && `${reminder.due_km} km`]
              .filter(Boolean)
              .join(" ou ")}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <a href={`/ordens/${orderId}/pdf`} target="_blank" className={buttonClass("primary", "h-10 text-sm")}>
            <FileDown className="size-4" /> Baixar PDF da OS
          </a>
          <button type="button" disabled={busy} onClick={() => start(() => regeneratePdf(orderId))} className={buttonClass("ghost", "h-10 text-sm")}>
            <RefreshCw className="size-4" /> {busy ? "Gerando…" : "Gerar de novo"}
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="mb-1 text-xl">Entrega</h2>
      <p className="mb-4 text-sm text-muted">Ao confirmar, a OS vira “Entregue”, o PDF é gerado e a próxima revisão fica agendada.</p>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="order_id" value={orderId} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Próxima revisão"><Input name="next_date" type="date" defaultValue={defaultDate} /></Field>
          <Field label="ou aos (km)"><Input name="next_km" type="number" min={1} defaultValue={defaultKm ?? ""} /></Field>
        </div>
        <FormMessage error={state?.error} />
        <Button type="submit" variant="dark" disabled={pending}>
          <PackageCheck className="size-4" /> {pending ? "Registrando…" : "Confirmar retirada"}
        </Button>
      </form>
    </Card>
  );
}
