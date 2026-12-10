export const CHECKLIST_AREAS = ["pintura", "pecas", "painel", "outro"] as const;
export type ChecklistArea = (typeof CHECKLIST_AREAS)[number];

export const AREA_LABEL: Record<ChecklistArea, string> = {
  pintura: "Pintura",
  pecas: "Peças",
  painel: "Painel",
  outro: "Outro",
};

/** Itens padrão do checklist de entrada. */
export const DEFAULT_CHECKLIST: { area: ChecklistArea; item: string }[] = [
  { area: "pintura", item: "Carenagem dianteira" },
  { area: "pintura", item: "Carenagem traseira" },
  { area: "pintura", item: "Laterais e base" },
  { area: "pecas", item: "Pneus" },
  { area: "pecas", item: "Freios" },
  { area: "pecas", item: "Guidão e manoplas" },
  { area: "pecas", item: "Luzes e setas" },
  { area: "pecas", item: "Suspensão" },
  { area: "painel", item: "Display liga e mostra carga" },
  { area: "painel", item: "Acelerador" },
  { area: "painel", item: "Buzina" },
];
