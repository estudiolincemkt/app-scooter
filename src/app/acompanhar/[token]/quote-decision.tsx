"use client";

import { useState, useTransition } from "react";
import { decideQuote } from "./actions";

export function QuoteDecision({ token, total }: { token: string; total: string }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState<"aprovado" | "recusado" | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (confirm) {
    return (
      <div className="mt-4 flex flex-col gap-2 rounded-xl bg-bg p-4 text-sm">
        <p>{confirm === "aprovado" ? `Confirmar a aprovação do orçamento de ${total}?` : "Confirmar a recusa do orçamento?"}</p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await decideQuote(token, confirm);
                if (res?.error) setError(res.error);
                setConfirm(null);
              })
            }
            className="h-11 flex-1 rounded-full bg-ink font-medium text-white disabled:opacity-50"
          >
            {pending ? "Enviando…" : "Confirmar"}
          </button>
          <button type="button" onClick={() => setConfirm(null)} className="h-11 flex-1 rounded-full border border-line">Voltar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" onClick={() => setConfirm("aprovado")} className="h-12 flex-1 rounded-full bg-primary font-medium text-white">Aprovar orçamento</button>
        <button type="button" onClick={() => setConfirm("recusado")} className="h-12 rounded-full border border-line px-5 text-muted">Recusar</button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
