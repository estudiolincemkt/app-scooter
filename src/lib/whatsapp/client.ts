import "server-only";
import config from "./templates.json";

export type MessageKind = keyof typeof config.templates;

const GRAPH_URL = "https://graph.facebook.com";

/** O disparo só liga quando as duas variáveis existem. Sem elas, o app apenas registra a mensagem. */
export function isWhatsAppEnabled() {
  return Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN);
}

/** Telefone brasileiro com DDD (10 ou 11 dígitos) ou já com código do país, no formato +55... */
export function toE164(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length <= 11 ? `+55${digits}` : `+${digits}`;
}

/** A Meta recusa parâmetros vazios, com quebra de linha, tab ou espaços repetidos. */
const param = (text: string) => ({ type: "text", text: text.replace(/\s+/g, " ").trim() || "-" });

export function renderText(kind: MessageKind, firstName: string, shopName: string) {
  return config.templates[kind].body.replace("{{1}}", () => firstName).replace("{{2}}", () => shopName);
}

export type SendResult = { ok: true; providerId: string } | { ok: false; error: string };

export async function sendTemplate(m: {
  messageId: string;
  kind: MessageKind;
  to: string;
  firstName: string;
  shopName: string;
  token: string;
}): Promise<SendResult> {
  const version = process.env.WHATSAPP_API_VERSION || "v26.0";
  try {
    const res = await fetch(`${GRAPH_URL}/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: toE164(m.to),
        type: "template",
        // Volta no webhook: liga o status à linha da fila mesmo que ele chegue antes desta resposta.
        biz_opaque_callback_data: m.messageId,
        template: {
          name: config.templates[m.kind].name,
          language: { code: config.language },
          components: [
            { type: "body", parameters: [param(m.firstName), param(m.shopName)] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: m.token }] },
          ],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json().catch(() => null);
    const providerId = data?.messages?.[0]?.id;
    if (res.ok && providerId) return { ok: true, providerId };
    const e = data?.error;
    return { ok: false, error: e ? `${e.code}: ${e.error_data?.details ?? e.message}` : `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Sem resposta da Meta em 10 segundos" : "Falha de conexão com a Meta" };
  }
}
