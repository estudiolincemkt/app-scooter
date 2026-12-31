"use client";

import { useActionState, useTransition } from "react";
import { Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { formatDateTime, formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { addQuoteItem, removeQuoteItem, sendQuote } from "../actions";

export type QuoteItem = { id: string; kind: "peca" | "mao_de_obra"; description: string; quantity: number; unit_price: number };
export type QuoteDecision = { decision: "aprovado" | "recusado"; decided_at: string; total: number } | null;

export function QuoteCard({
  orderId,
  items,
  decision,
  sentAt,
  whatsappOn,
  locked,
}: {
  orderId: string;
  items: QuoteItem[];
  decision: QuoteDecision;
  sentAt: string | null;
  whatsappOn: boolean;
  locked: boolean;
}) {
  const [state, action, pending] = useActionState(addQuoteItem, null);
  const [busy, start] = useTransition();
  const total = items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0);
  const editable = !decision && !locked;

  return (
    <Card className="lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">Orçamento</h2>
        {decision ? (
          <span className={cn("rounded-full px-3 py-1 text-xs font-medium", decision.decision === "aprovado" ? "bg-primary-soft text-primary-strong" : "bg-danger-soft text-danger")}>
            {decision.decision === "aprovado" ? "Aprovado" : "Recusado"} pelo cliente em {formatDateTime(decision.decided_at)}
          </span>
        ) : sentAt ? (
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs">Aguardando aprovação desde {formatDateTime(sentAt)}</span>
        ) : null}
      </div>

      {items.length > 0 && (
        <ul className={cn("mb-4 divide-y divide-line text-sm", busy && "opacity-60")}>
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-2">
              <span className="w-24 shrink-0 text-xs text-muted">{i.kind === "peca" ? "Peça" : "Mão de obra"}</span>
              <span className="flex-1">{Number(i.quantity)}× {i.description}</span>
              <span>{formatMoney(Number(i.quantity) * Number(i.unit_price))}</span>
              {editable && (
                <button type="button" onClick={() => start(() => removeQuoteItem(orderId, i.id))} className="text-subtle hover:text-danger" title="Remover">
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
          <li className="flex justify-between py-2 font-medium">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </li>
        </ul>
      )}

      {editable && (
        <form action={action} className="grid grid-cols-2 gap-2 md:grid-cols-[130px_1fr_80px_120px_auto]">
          <input type="hidden" name="order_id" value={orderId} />
          <select name="kind" className="h-11 rounded-xl border border-line bg-surface px-3 text-sm">
            <option value="peca">Peça</option>
            <option value="mao_de_obra">Mão de obra</option>
          </select>
          <Input name="description" required placeholder="Descrição" className="py-2" />
          <Input name="quantity" type="number" min="0.01" step="0.01" defaultValue="1" required className="py-2" aria-label="Quantidade" />
          <Input name="unit_price" type="number" min="0" step="0.01" required placeholder="Valor (R$)" className="py-2" />
          <Button type="submit" variant="secondary" disabled={pending} className="col-span-2 md:col-span-1">Adicionar</Button>
        </form>
      )}
      <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
        <FormMessage error={state?.error} />
        {editable && items.length > 0 && (
          <Button type="button" disabled={busy} onClick={() => start(() => sendQuote(orderId))} className="md:ml-auto">
            <Send className="size-4" /> {sentAt ? "Reenviar para aprovação" : "Enviar para aprovação"}
          </Button>
        )}
      </div>
      {editable && items.length > 0 && (
        <p className="mt-2 text-xs text-subtle">{whatsappOn ? "O cliente recebe o link pelo WhatsApp e aprova por ele." : "O cliente aprova pelo mesmo link de acompanhamento. Enquanto o WhatsApp automático não entra, compartilhe o link."}</p>
      )}
    </Card>
  );
}
