"use client";

import { useTransition } from "react";
import { RotateCw } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { resendMessage } from "../actions";

export type OrderMessage = {
  id: string;
  kind: "link_os" | "orcamento" | "pronto" | "lembrete_revisao";
  status: "pendente" | "enviado" | "falhou" | "ignorado";
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
};

const KIND_LABEL: Record<OrderMessage["kind"], string> = {
  link_os: "Abertura da OS",
  orcamento: "Orçamento",
  pronto: "Pronto para retirada",
  lembrete_revisao: "Lembrete de revisão",
};

function describe(m: OrderMessage) {
  if (m.status === "falhou") return "Falhou";
  if (m.status !== "enviado") return "Não enviado";
  if (m.read_at) return `Lido em ${formatDateTime(m.read_at)}`;
  if (m.delivered_at) return `Entregue em ${formatDateTime(m.delivered_at)}`;
  return m.sent_at ? `Enviado em ${formatDateTime(m.sent_at)}` : "Enviado";
}

export function MessageList({ orderId, messages }: { orderId: string; messages: OrderMessage[] }) {
  const [pending, start] = useTransition();
  return (
    <div>
      <h3 className="mb-2 font-medium">Avisos no WhatsApp</h3>
      {messages.length === 0 && <p className="text-sm text-muted">Nenhum aviso enviado.</p>}
      <ul className={cn("flex flex-col gap-2 text-sm", pending && "opacity-60")}>
        {messages.map((m) => (
          <li key={m.id} className="flex items-center gap-3">
            <span className="min-w-0 flex-1">
              <span className="block">{KIND_LABEL[m.kind]}</span>
              <span className={cn("block text-xs", m.status === "falhou" ? "text-danger" : "text-muted")}>{describe(m)}</span>
            </span>
            {(m.status === "falhou" || m.status === "pendente") && (
              <button
                type="button"
                disabled={pending}
                onClick={() => start(() => resendMessage(orderId, m.id))}
                className="flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-xs hover:border-ink disabled:opacity-50"
              >
                <RotateCw className="size-3.5" /> {m.status === "falhou" ? "Reenviar" : "Enviar"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
