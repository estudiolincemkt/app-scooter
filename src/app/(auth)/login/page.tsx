import type { Metadata } from "next";
import { Zap } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-lg">
          <span className="grid size-9 place-items-center rounded-full bg-primary"><Zap className="size-5" /></span>
          App Scooter
        </div>
        <div>
          <h2 className="text-5xl leading-tight">
            Receba, acompanhe e entregue
            <br />
            <span className="text-primary">cada revisão da sua oficina.</span>
          </h2>
          <p className="mt-4 max-w-md text-white/60">
            Ordem de serviço digital com fotos, assinatura e link para o cliente acompanhar tudo pelo celular.
          </p>
        </div>
        <p className="text-sm text-white/40">Scooters, e-bikes e patinetes elétricos</p>
        <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-primary/20 blur-3xl" />
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h1 className="mb-2 text-4xl">Entrar</h1>
          <p className="mb-8 text-muted">Acesse o painel da sua oficina.</p>
          <LoginForm next={typeof next === "string" ? next : undefined} />
        </div>
      </section>
    </main>
  );
}
