import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Nova OS" };

export default function NovaOSPage() {
  return (
    <>
      <PageHeader eyebrow="Ordens / Nova OS" title="Nova ordem de serviço" />
      <ComingSoon what="Busca do veículo por série ou placa, checklist com fotos e assinatura." week={2} />
    </>
  );
}
