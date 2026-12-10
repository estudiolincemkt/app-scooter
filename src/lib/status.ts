export const ORDER_STATUSES = ["recebido", "em_diagnostico", "aguardando_peca", "pronto", "entregue"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  recebido: "Recebido",
  em_diagnostico: "Em diagnóstico",
  aguardando_peca: "Aguardando peça",
  pronto: "Pronto",
  entregue: "Entregue",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  recebido: "bg-st-recebido",
  em_diagnostico: "bg-st-diagnostico",
  aguardando_peca: "bg-st-peca",
  pronto: "bg-st-pronto",
  entregue: "bg-st-entregue",
};
