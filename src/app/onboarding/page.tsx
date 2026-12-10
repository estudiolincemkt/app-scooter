import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Sua oficina" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  const { count } = await supabase.from("shop_members").select("*", { count: "exact", head: true });
  if (count) redirect("/painel");

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-md">
        <p className="mb-1 text-sm text-muted">Passo 1 de 1</p>
        <h1 className="mb-2 text-4xl">Cadastre sua oficina</h1>
        <p className="mb-8 text-muted">Leva um minuto. Os outros detalhes você ajusta depois em Configurações.</p>
        <OnboardingForm />
      </div>
    </main>
  );
}
