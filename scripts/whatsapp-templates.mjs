// Cadastra os modelos de mensagem na Meta e mostra a situação de cada um.
// No EasyPanel: serviço app > Console > node scripts/whatsapp-templates.mjs
// Só consultar, sem cadastrar: node scripts/whatsapp-templates.mjs --status
import { readFile } from "node:fs/promises";

const { WHATSAPP_ACCESS_TOKEN: token, WHATSAPP_BUSINESS_ACCOUNT_ID: waba, APP_URL: appUrl, WHATSAPP_API_VERSION } = process.env;
if (!token || !waba || !appUrl?.startsWith("https://")) {
  console.error("Configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_BUSINESS_ACCOUNT_ID e APP_URL (com https://).");
  process.exit(1);
}
const url = `https://graph.facebook.com/${WHATSAPP_API_VERSION || "v26.0"}/${waba}/message_templates`;
const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
const config = JSON.parse(await readFile(new URL("../src/lib/whatsapp/templates.json", import.meta.url), "utf8"));

async function call(target, init) {
  const res = await fetch(target, { headers, ...init });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.error_user_msg ?? data.error?.message ?? `HTTP ${res.status}`);
  return data;
}

const existing = new Map((await call(`${url}?fields=name,status,category,language&limit=200`)).data
  .filter((t) => t.language === config.language).map((t) => [t.name, t]));

let failed = false;
for (const t of Object.values(config.templates)) {
  const found = existing.get(t.name);
  if (found || process.argv.includes("--status")) {
    console.log(`${t.name}: ${found ? `${found.status} (${found.category})` : "não cadastrado"}`);
    continue;
  }
  try {
    const r = await call(url, {
      method: "POST",
      body: JSON.stringify({
        name: t.name,
        language: config.language,
        category: config.category,
        components: [
          { type: "BODY", text: t.body, example: { body_text: [config.examples] } },
          { type: "FOOTER", text: config.footer },
          {
            type: "BUTTONS",
            buttons: [{ type: "URL", text: t.button, url: `${appUrl}/acompanhar/{{1}}`, example: [`${appUrl}/acompanhar/0123456789abcdef0123456789abcdef`] }],
          },
        ],
      }),
    });
    console.log(`${t.name}: cadastrado, ${r.status} (${r.category})`);
  } catch (e) {
    failed = true;
    console.error(`${t.name}: recusado, ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
