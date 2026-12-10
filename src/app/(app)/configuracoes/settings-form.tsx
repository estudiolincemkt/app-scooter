"use client";

import { useActionState } from "react";
import type { Shop } from "@/lib/shop";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { updateShop } from "./actions";

export function SettingsForm({ shop, canEdit }: { shop: Shop; canEdit: boolean }) {
  const [state, action, pending] = useActionState(updateShop, null);
  return (
    <form action={action} className="grid gap-3 lg:grid-cols-2">
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl">Dados da oficina</h2>
        <Field label="Nome"><Input name="name" defaultValue={shop.name} required disabled={!canEdit} /></Field>
        <Field label="WhatsApp" hint="Com DDD. Aparece no link do cliente.">
          <Input name="whatsapp" inputMode="tel" defaultValue={shop.whatsapp ?? ""} disabled={!canEdit} />
        </Field>
        <Field label="Endereço"><Input name="address" defaultValue={shop.address ?? ""} disabled={!canEdit} /></Field>
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl">Revisão e termos</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Próxima revisão (dias)">
            <Input name="review_interval_days" type="number" min={1} defaultValue={shop.review_interval_days} disabled={!canEdit} />
          </Field>
          <Field label="ou a cada (km)">
            <Input name="review_interval_km" type="number" min={1} defaultValue={shop.review_interval_km ?? ""} disabled={!canEdit} />
          </Field>
        </div>
        <Field label="Termo que o cliente assina na entrada">
          <Textarea name="terms" defaultValue={shop.terms} disabled={!canEdit} />
        </Field>
      </Card>
      <div className="flex flex-col gap-3 lg:col-span-2 lg:flex-row lg:items-center">
        <FormMessage error={state?.error} ok={state?.ok} />
        {canEdit && <Button type="submit" disabled={pending} className="lg:ml-auto">{pending ? "Salvando…" : "Salvar"}</Button>}
      </div>
    </form>
  );
}
