import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type MessageKind = "link_os" | "orcamento" | "pronto" | "lembrete_revisao";

const TEXT: Record<MessageKind, (o: { name: string; shop: string; url: string }) => string> = {
  link_os: (o) => `Olá, ${o.name}! Recebemos seu veículo na ${o.shop}. Acompanhe a revisão por aqui: ${o.url}`,
  orcamento: (o) => `Olá, ${o.name}! O orçamento da sua revisão na ${o.shop} está pronto. Veja e aprove pelo link: ${o.url}`,
  pronto: (o) => `Olá, ${o.name}! Seu veículo está pronto para retirada na ${o.shop}. Detalhes: ${o.url}`,
  lembrete_revisao: (o) => `Olá, ${o.name}! Está chegando a hora da próxima revisão na ${o.shop}. ${o.url}`,
};

/**
 * Registra a mensagem na fila (outbound_messages). No MVP nada é disparado:
 * a integração com a API oficial do WhatsApp vai ler os itens "pendente" desta fila.
 */
export async function enqueueMessage(supabase: SupabaseClient, shop: { id: string; name: string }, orderId: string, kind: MessageKind) {
  const { data } = await supabase
    .from("service_orders")
    .select("public_token, vehicles(customers(id, name, whatsapp))")
    .eq("id", orderId)
    .maybeSingle();
  const customer = (data?.vehicles as unknown as { customers: { id: string; name: string; whatsapp: string } | null } | null)?.customers;
  if (!data || !customer) return;

  const url = `${process.env.APP_URL}/acompanhar/${data.public_token}`;
  const text = TEXT[kind]({ name: customer.name.split(" ")[0], shop: shop.name, url });
  await supabase.from("outbound_messages").insert({
    shop_id: shop.id,
    order_id: orderId,
    customer_id: customer.id,
    kind,
    to_whatsapp: customer.whatsapp,
    payload: { text, url },
  });
}
