-- APP-SCOOTER: disparo do WhatsApp (API oficial da Meta)
-- Rode no Supabase: SQL Editor > cole tudo > Run. Pode rodar mais de uma vez.
alter table public.outbound_messages
  add column if not exists sending_at timestamptz,   -- reserva durante o envio, evita disparo duplicado
  add column if not exists delivered_at timestamptz, -- preenchido pelo webhook da Meta
  add column if not exists read_at timestamptz;

create index if not exists outbound_messages_order_idx on public.outbound_messages (order_id, created_at desc);
