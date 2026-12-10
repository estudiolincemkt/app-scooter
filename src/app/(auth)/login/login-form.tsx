"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { signIn, signUp } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [state, action, pending] = useActionState(mode === "entrar" ? signIn : signUp, null);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="E-mail">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Senha" hint={mode === "criar" ? "Mínimo de 8 caracteres." : undefined}>
        <Input name="password" type="password" autoComplete={mode === "entrar" ? "current-password" : "new-password"} required />
      </Field>
      <FormMessage error={state?.error} ok={state?.ok} />
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Criar conta"}
      </Button>
      <button
        type="button"
        onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")}
        className="text-sm text-muted hover:text-ink"
      >
        {mode === "entrar" ? "Primeira vez? Crie a conta da sua oficina" : "Já tem conta? Entrar"}
      </button>
    </form>
  );
}
