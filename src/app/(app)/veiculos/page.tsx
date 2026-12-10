import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Veículos" };

export default function VeiculosPage() {
  return (
    <>
      <PageHeader eyebrow="Oficina" title="Veículos" />
      <ComingSoon what="Cadastro de veículos e clientes, com histórico de revisões." week={2} />
    </>
  );
}
