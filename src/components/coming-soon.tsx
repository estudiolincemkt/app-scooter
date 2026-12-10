import { Card } from "@/components/ui/card";

export function ComingSoon({ what, week }: { what: string; week: number }) {
  return (
    <Card className="flex flex-col items-start gap-2 py-12">
      <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-strong">Semana {week}</span>
      <p className="text-lg">{what}</p>
      <p className="text-sm text-muted">Esta tela entra na próxima etapa do MVP.</p>
    </Card>
  );
}
