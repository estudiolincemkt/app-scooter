-- APP-SCOOTER: esquema inicial do MVP (OS digital)
-- Rode no Supabase: SQL Editor > cole tudo > Run. Ou: supabase db push.

-- Tipos ---------------------------------------------------------------------
create type public.member_role as enum ('owner', 'attendant', 'technician');
create type public.vehicle_type as enum ('scooter', 'ebike', 'patinete', 'outro');
create type public.order_status as enum ('recebido', 'em_diagnostico', 'aguardando_peca', 'pronto', 'entregue');
create type public.checklist_area as enum ('pintura', 'pecas', 'painel', 'outro');
create type public.checklist_condition as enum ('ok', 'avaria');
create type public.quote_item_kind as enum ('peca', 'mao_de_obra');
create type public.quote_decision as enum ('aprovado', 'recusado');
create type public.reminder_status as enum ('agendado', 'avisado', 'feito');
create type public.message_kind as enum ('link_os', 'orcamento', 'pronto', 'lembrete_revisao');
create type public.message_status as enum ('pendente', 'enviado', 'falhou', 'ignorado');

-- Lojas e membros -----------------------------------------------------------
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_path text,
  whatsapp text,
  address text,
  terms text not null default 'Declaro que as informações e fotos do check-in correspondem ao estado do veículo na entrega à loja.',
  review_interval_days int not null default 180,
  review_interval_km int,
  next_order_number int not null default 1,
  created_at timestamptz not null default now()
);

create table public.shop_members (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'attendant',
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

-- Clientes e veículos -------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  whatsapp text not null,
  cpf text,
  email text,
  created_at timestamptz not null default now()
);
create index on public.customers (shop_id);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  type public.vehicle_type not null default 'scooter',
  brand text,
  model text not null,
  serial_number text,
  plate text,
  battery_ah numeric(6,1),
  battery_serial text,
  current_km int,
  created_at timestamptz not null default now()
);
create index on public.vehicles (shop_id);
create unique index vehicles_shop_serial_uniq on public.vehicles (shop_id, upper(serial_number)) where serial_number is not null;
create index vehicles_shop_plate_idx on public.vehicles (shop_id, upper(plate));

-- Ordens de serviço ---------------------------------------------------------
create table public.service_orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  number int not null,
  status public.order_status not null default 'recebido',
  km_in int,
  reported_issue text,
  signature_path text,
  signed_at timestamptz,
  public_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  ready_at timestamptz,
  delivered_at timestamptz,
  pdf_path text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (shop_id, number)
);
create index on public.service_orders (shop_id, status);
create index on public.service_orders (vehicle_id);

create table public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.service_orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index on public.order_status_events (order_id);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.service_orders(id) on delete cascade,
  area public.checklist_area not null,
  item text not null,
  condition public.checklist_condition not null default 'ok',
  note text,
  position int not null default 0
);
create index on public.checklist_items (order_id);

create table public.order_photos (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.service_orders(id) on delete cascade,
  checklist_item_id uuid references public.checklist_items(id) on delete set null,
  storage_path text not null,
  caption text,
  created_at timestamptz not null default now()
);
create index on public.order_photos (order_id);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.service_orders(id) on delete cascade,
  kind public.quote_item_kind not null,
  description text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  position int not null default 0
);
create index on public.quote_items (order_id);

create table public.quote_approvals (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.service_orders(id) on delete cascade,
  decision public.quote_decision not null,
  total numeric(12,2) not null,
  ip text,
  user_agent text,
  decided_at timestamptz not null default now()
);
create index on public.quote_approvals (order_id);

create table public.service_reminders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  order_id uuid references public.service_orders(id) on delete set null,
  due_date date,
  due_km int,
  status public.reminder_status not null default 'agendado',
  created_at timestamptz not null default now()
);
create index on public.service_reminders (shop_id, due_date);

-- Fila de mensagens: ponto de integração com a API oficial do WhatsApp.
-- No MVP só registra; o disparo entra numa fase seguinte.
create table public.outbound_messages (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  order_id uuid references public.service_orders(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  kind public.message_kind not null,
  to_whatsapp text not null,
  payload jsonb not null default '{}'::jsonb,
  status public.message_status not null default 'pendente',
  provider_message_id text,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index on public.outbound_messages (shop_id, status);

-- Funções auxiliares --------------------------------------------------------
create or replace function public.is_shop_member(p_shop uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shop_members where shop_id = p_shop and user_id = auth.uid());
$$;

create or replace function public.order_shop(p_order uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select shop_id from public.service_orders where id = p_order;
$$;

-- Número sequencial da OS por loja
create or replace function public.set_order_number()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.shops set next_order_number = next_order_number + 1
   where id = new.shop_id
  returning next_order_number - 1 into new.number;
  return new;
end $$;
create trigger service_orders_number before insert on public.service_orders
for each row execute function public.set_order_number();

-- Registra cada mudança de status e as datas de pronto/entrega
create or replace function public.track_order_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_events (order_id, status, created_by)
    values (new.id, new.status, auth.uid());
    if new.status = 'pronto' and new.ready_at is null then
      update public.service_orders set ready_at = now() where id = new.id;
    elsif new.status = 'entregue' and new.delivered_at is null then
      update public.service_orders set delivered_at = now() where id = new.id;
    end if;
  end if;
  return null;
end $$;
create trigger service_orders_status after insert or update of status on public.service_orders
for each row execute function public.track_order_status();

-- Cria a loja e coloca quem criou como dono
create or replace function public.create_shop(p_name text, p_whatsapp text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_shop uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.shops (name, whatsapp) values (p_name, p_whatsapp) returning id into v_shop;
  insert into public.shop_members (shop_id, user_id, role) values (v_shop, auth.uid(), 'owner');
  return v_shop;
end $$;
revoke all on function public.create_shop(text, text) from public, anon;
grant execute on function public.create_shop(text, text) to authenticated;

-- Página pública do cliente: lê a OS pelo token, sem abrir as tabelas ao anônimo
create or replace function public.get_public_order(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', o.number,
    'status', o.status,
    'created_at', o.created_at,
    'ready_at', o.ready_at,
    'delivered_at', o.delivered_at,
    'reported_issue', o.reported_issue,
    'shop', jsonb_build_object('name', s.name, 'whatsapp', s.whatsapp, 'address', s.address, 'logo_path', s.logo_path),
    'vehicle', jsonb_build_object('type', v.type, 'brand', v.brand, 'model', v.model, 'plate', v.plate),
    'customer_first_name', split_part(c.name, ' ', 1),
    'events', coalesce((select jsonb_agg(jsonb_build_object('status', e.status, 'at', e.created_at) order by e.created_at)
                        from public.order_status_events e where e.order_id = o.id), '[]'::jsonb),
    'quote', coalesce((select jsonb_agg(jsonb_build_object('kind', q.kind, 'description', q.description,
                                 'quantity', q.quantity, 'unit_price', q.unit_price) order by q.position)
                       from public.quote_items q where q.order_id = o.id), '[]'::jsonb),
    'quote_decision', (select jsonb_build_object('decision', a.decision, 'at', a.decided_at)
                       from public.quote_approvals a where a.order_id = o.id order by a.decided_at desc limit 1)
  )
  from public.service_orders o
  join public.shops s on s.id = o.shop_id
  join public.vehicles v on v.id = o.vehicle_id
  join public.customers c on c.id = v.customer_id
  where o.public_token = p_token;
$$;
grant execute on function public.get_public_order(text) to anon, authenticated;

-- Aprovação do orçamento pelo link
create or replace function public.decide_quote(p_token text, p_decision public.quote_decision, p_ip text default null, p_user_agent text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_order uuid; v_total numeric(12,2);
begin
  select id into v_order from public.service_orders where public_token = p_token and status <> 'entregue';
  if v_order is null then raise exception 'order not found'; end if;
  if exists (select 1 from public.quote_approvals where order_id = v_order) then
    raise exception 'quote already decided';
  end if;
  select coalesce(sum(quantity * unit_price), 0) into v_total from public.quote_items where order_id = v_order;
  if v_total = 0 then raise exception 'empty quote'; end if;
  insert into public.quote_approvals (order_id, decision, total, ip, user_agent)
  values (v_order, p_decision, v_total, p_ip, p_user_agent);
  return jsonb_build_object('decision', p_decision, 'total', v_total);
end $$;
grant execute on function public.decide_quote(text, public.quote_decision, text, text) to anon, authenticated;

-- RLS -----------------------------------------------------------------------
alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.customers enable row level security;
alter table public.vehicles enable row level security;
alter table public.service_orders enable row level security;
alter table public.order_status_events enable row level security;
alter table public.checklist_items enable row level security;
alter table public.order_photos enable row level security;
alter table public.quote_items enable row level security;
alter table public.quote_approvals enable row level security;
alter table public.service_reminders enable row level security;
alter table public.outbound_messages enable row level security;

create policy "membros veem a loja" on public.shops for select to authenticated using (public.is_shop_member(id));
create policy "dono edita a loja" on public.shops for update to authenticated
  using (exists (select 1 from public.shop_members m where m.shop_id = id and m.user_id = auth.uid() and m.role = 'owner'));

create policy "membros veem a equipe" on public.shop_members for select to authenticated using (public.is_shop_member(shop_id));

-- Tabelas com shop_id: acesso total para membros da loja
do $$
declare t text;
begin
  foreach t in array array['customers', 'vehicles', 'service_orders', 'service_reminders', 'outbound_messages'] loop
    execute format('create policy "membros da loja" on public.%I for all to authenticated
                    using (public.is_shop_member(shop_id)) with check (public.is_shop_member(shop_id))', t);
  end loop;
  foreach t in array array['order_status_events', 'checklist_items', 'order_photos', 'quote_items', 'quote_approvals'] loop
    execute format('create policy "membros da loja" on public.%I for all to authenticated
                    using (public.is_shop_member(public.order_shop(order_id)))
                    with check (public.is_shop_member(public.order_shop(order_id)))', t);
  end loop;
end $$;

-- Storage: bucket privado, arquivos em <shop_id>/... ---------------------------
insert into storage.buckets (id, name, public) values ('os-files', 'os-files', false)
on conflict (id) do nothing;

create policy "membros leem arquivos da loja" on storage.objects for select to authenticated
  using (bucket_id = 'os-files' and public.is_shop_member(((storage.foldername(name))[1])::uuid));
create policy "membros enviam arquivos da loja" on storage.objects for insert to authenticated
  with check (bucket_id = 'os-files' and public.is_shop_member(((storage.foldername(name))[1])::uuid));
create policy "membros apagam arquivos da loja" on storage.objects for delete to authenticated
  using (bucket_id = 'os-files' and public.is_shop_member(((storage.foldername(name))[1])::uuid));
