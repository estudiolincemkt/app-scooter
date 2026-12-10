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
1. Supabase > SQL Editor > cole `supabase/migrations/0001_init.sql` > Run.
2. Authentication > URL Configuration:
   - Site URL: URL pública do app
   - Redirect URLs: `<URL do app>/auth/callback`

O que o esquema já traz:
- Lojas, membros, clientes, veículos, OS, eventos de status, checklist, fotos, orçamento, aprovação, lembretes.
- Número da OS sequencial por loja; data de "pronto" e "entregue" gravadas automaticamente na troca de status.
- `get_public_order(token)` e `decide_quote(token, ...)`: a página do cliente lê e aprova pelo token, sem abrir as tabelas.
- `outbound_messages`: fila para a futura integração com a API oficial do WhatsApp (no MVP só registra).
- Bucket privado `os-files` com pastas por loja (`<shop_id>/...`).

## Deploy no EasyPanel
- Tipo: App, fonte GitHub, build por **Dockerfile**, porta **3000**.
- Variáveis de ambiente (lidas em tempo de execução, sem build args): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_URL`.
- As chaves ficam só no EasyPanel, nunca no repositório.

## Rotas
| Rota | O que é |
|---|---|
| `/login` | Entrar ou criar conta |
| `/onboarding` | Cadastro da oficina |
| `/painel` | Dashboard |
| `/ordens`, `/ordens/nova`, `/veiculos` | Semana 2 |
| `/configuracoes` | Dados da loja, revisão e termos |
| `/acompanhar/<token>` | Página pública do cliente |
