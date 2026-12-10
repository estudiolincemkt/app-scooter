import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { VehicleForm } from "./vehicle-form";

export const metadata: Metadata = { title: "Cadastrar veículo" };

export default async function NovoVeiculoPage({ searchParams }: PageProps<"/veiculos/novo">) {
  const { serie, para } = await searchParams;
  return (
    <>
      <PageHeader eyebrow={para === "os" ? "Nova OS · passo 1" : "Veículos"} title="Cadastrar veículo" />
      <VehicleForm serial={typeof serie === "string" ? serie : undefined} forNewOrder={para === "os"} />
    </>
  );
}
