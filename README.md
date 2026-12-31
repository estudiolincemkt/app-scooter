# App Scooter (nome provisório)

MVP de ordem de serviço digital para oficinas de scooters, e-bikes e patinetes elétricos.
Plano completo: Claude Doc "MVP OS digital para oficinas de scooters".

## Stack
- Next.js 16 (App Router) como PWA, `output: "standalone"`
- Supabase na nuvem: Postgres + Auth + Storage, com RLS por loja
- Deploy: Docker na VPS (EasyPanel)

## Rodar localmente
```bash
cp .env.example .env.local   # preencha a publishable key
npm install
npm run dev
```

## Banco (Supabase)
1. Supabase > SQL Editor > cole `supabase/migrations/0001_init.sql` > Run. Depois, o mesmo com `0002_whatsapp.sql`.
2. Authentication > URL Configuration:
   - Site URL: URL pública do app
   - Redirect URLs: `<URL do app>/auth/callback`

O que o esquema já traz:
- Lojas, membros, clientes, veículos, OS, eventos de status, checklist, fotos, orçamento, aprovação, lembretes.
- Número da OS sequencial por loja; data de "pronto" e "entregue" gravadas automaticamente na troca de status.
- `get_public_order(token)` e `decide_quote(token, ...)`: a página do cliente lê e aprova pelo token, sem abrir as tabelas.
- `outbound_messages`: histórico das mensagens do WhatsApp, com envio, entrega e leitura.
- Bucket privado `os-files` com pastas por loja (`<shop_id>/...`).

## Deploy no EasyPanel
- Tipo: App, fonte GitHub, build por **Dockerfile**, porta **3000**.
- Variáveis de ambiente (lidas em tempo de execução, sem build args): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_URL`.
- As chaves ficam só no EasyPanel, nunca no repositório.

## WhatsApp (API oficial da Meta)
Um número só, do app, envia os avisos de todas as oficinas. Sem `WHATSAPP_PHONE_NUMBER_ID` e `WHATSAPP_ACCESS_TOKEN`, nada é disparado.

Para ligar, nesta ordem:
1. Definir o domínio final em `APP_URL`. O botão dos modelos fica preso a esse domínio: se ele mudar, os modelos precisam ser editados na Meta.
2. Rodar `supabase/migrations/0002_whatsapp.sql` no Supabase.
3. Na Meta: criar o app com WhatsApp, cadastrar o número, a forma de pagamento e um token permanente de usuário do sistema (permissões `whatsapp_business_messaging` e `whatsapp_business_management`).
4. No EasyPanel, preencher `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` e `SUPABASE_SECRET_KEY`, e implantar.
5. No Console do serviço: `node scripts/whatsapp-templates.mjs`. Com `--status`, mostra se a Meta já aprovou. Textos em `src/lib/whatsapp/templates.json`.
6. Na Meta, webhook: URL `<APP_URL>/api/whatsapp/webhook`, o mesmo `WHATSAPP_VERIFY_TOKEN`, campo `messages`.
7. Com os modelos aprovados, preencher `WHATSAPP_PHONE_NUMBER_ID` e implantar. É esta variável que liga o disparo.

Mensagens registradas antes de ligar não saem sozinhas. Falhas aparecem na OS com o botão "Reenviar".
As respostas do cliente a esse número não são lidas pelo app: a conversa é com a oficina, pelo link.

## Rotas
| Rota | O que é |
|---|---|
| `/login` | Entrar ou criar conta |
| `/onboarding` | Cadastro da oficina |
| `/painel` | Dashboard |
| `/ordens`, `/ordens/nova`, `/veiculos` | Semana 2 |
| `/configuracoes` | Dados da loja, revisão e termos |
| `/acompanhar/<token>` | Página pública do cliente |
