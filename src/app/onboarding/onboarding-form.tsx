"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { createShop } from "./actions";

export function OnboardingForm() {
  const [state, action, pending] = useActionState(createShop, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Nome da oficina">
        <Input name="name" required placeholder="Ex.: Volt Scooters" />
      </Field>
      <Field label="WhatsApp da oficina" hint="Com DDD. Aparece no link que o cliente recebe.">
        <Input name="whatsapp" inputMode="tel" placeholder="(48) 99999-9999" />
      </Field>
      <FormMessage error={state?.error} />
      <Button type="submit" disabled={pending}>{pending ? "Criando…" : "Criar oficina"}</Button>
    </form>
  );
}
