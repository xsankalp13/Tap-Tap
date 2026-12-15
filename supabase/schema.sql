-- Tap Tap — database schema.
-- Run this whole file once in Supabase → SQL Editor.

create extension if not exists pgcrypto;

-- ───────────────────────── Tables ─────────────────────────

create table public.restaurants (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  tagline       text,
  logo_url      text,
  primary_color text not null default '#e11d48' check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  num_tables    int  not null default 10 check (num_tables between 1 and 500),
  google_place_id text check (google_place_id is null or google_place_id ~ '^[A-Za-z0-9_-]{10,200}$'),  -- for the Google review NFC card
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- One row per login. role = 'superadmin' (restaurant_id null) or 'restaurant_admin'.
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  role          text not null check (role in ('superadmin', 'restaurant_admin')),
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  created_at    timestamptz not null default now(),
  check ((role = 'superadmin' and restaurant_id is null)
      or (role = 'restaurant_admin' and restaurant_id is not null))
);

create table public.categories (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name          text not null,
  sort_order    int  not null default 0
);
create index on public.categories (restaurant_id, sort_order);

create table public.menu_items (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id   uuid references public.categories(id) on delete set null,
  name          text not null,
  description   text,
  price         numeric(10,2) not null check (price >= 0),   -- INR
  image_url     text,
  is_veg        boolean not null default true,
  is_available  boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);
create index on public.menu_items (restaurant_id, category_id);

create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      bigint generated always as identity,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  table_number  int  not null check (table_number >= 1),
  customer_name text not null,
  note          text,
  status        text not null default 'new'
                check (status in ('new', 'preparing', 'ready', 'completed', 'cancelled')),
  total         numeric(10,2) not null default 0,
  is_paid       boolean not null default false,   -- settled at the restaurant
  paid_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index on public.orders (restaurant_id, created_at desc);
create index on public.orders (restaurant_id, table_number) where not is_paid;

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  name         text not null,            -- snapshot, so later menu edits don't rewrite history
  price        numeric(10,2) not null,   -- snapshot
  quantity     int not null check (quantity between 1 and 20)
);
create index on public.order_items (order_id);

-- ───────────────────── Helper functions ─────────────────────
-- security definer so they can read profiles without tripping RLS recursion.

create or replace function public.is_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'superadmin');
$$;

create or replace function public.my_restaurant_id() returns uuid
language sql stable security definer set search_path = public as $$
  select restaurant_id from profiles where id = auth.uid();
$$;

-- ───────────────────────── RLS ─────────────────────────

alter table public.restaurants enable row level security;
alter table public.profiles    enable row level security;
alter table public.categories  enable row level security;
alter table public.menu_items  enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- profiles: you can read your own row; superadmin reads all. Writes happen only
-- through the service-role key on the server.
create policy "profiles read own"        on public.profiles for select using (id = auth.uid());
create policy "profiles superadmin read" on public.profiles for select using (public.is_superadmin());

-- restaurants: public can see active ones (customer menu); staff see their own; superadmin everything.
create policy "restaurants public read"     on public.restaurants for select using (is_active);
create policy "restaurants staff read own"  on public.restaurants for select using (id = public.my_restaurant_id());
create policy "restaurants superadmin all"  on public.restaurants for all
  using (public.is_superadmin()) with check (public.is_superadmin());

-- categories + menu_items: public read for active restaurants; staff manage their own; superadmin all.
create policy "categories public read" on public.categories for select
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));
create policy "categories staff all" on public.categories for all
  using (restaurant_id = public.my_restaurant_id()) with check (restaurant_id = public.my_restaurant_id());
create policy "categories superadmin all" on public.categories for all
  using (public.is_superadmin()) with check (public.is_superadmin());

create policy "menu_items public read" on public.menu_items for select
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));
create policy "menu_items staff all" on public.menu_items for all
  using (restaurant_id = public.my_restaurant_id()) with check (restaurant_id = public.my_restaurant_id());
create policy "menu_items superadmin all" on public.menu_items for all
  using (public.is_superadmin()) with check (public.is_superadmin());

-- orders: customers never touch these tables directly (they use place_order / get_order below).
-- Staff can read and update (status changes) their own restaurant's orders. Nobody can delete.
create policy "orders staff read"   on public.orders for select using (restaurant_id = public.my_restaurant_id());
create policy "orders staff update" on public.orders for update
  using (restaurant_id = public.my_restaurant_id()) with check (restaurant_id = public.my_restaurant_id());
create policy "orders superadmin read" on public.orders for select using (public.is_superadmin());

create policy "order_items staff read" on public.order_items for select
  using (exists (select 1 from orders o where o.id = order_id and o.restaurant_id = public.my_restaurant_id()));
create policy "order_items superadmin read" on public.order_items for select using (public.is_superadmin());

-- Staff may only change status and payment fields of an order.
revoke update on public.orders from authenticated, anon;
grant  update (status, is_paid, paid_at) on public.orders to authenticated;

-- ─────────────── Customer ordering (no login) ───────────────
-- Prices are always read from menu_items here, never trusted from the browser.

create or replace function public.place_order(
  p_slug  text,
  p_table int,
  p_name  text,
  p_note  text,
  p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  r        restaurants;
  mi       menu_items;
  it       jsonb;
  qty      int;
  v_total  numeric := 0;
  v_order  uuid;
begin
  select * into r from restaurants where slug = p_slug and is_active;
  if not found then raise exception 'Restaurant not found'; end if;

  if p_table is null or p_table < 1 or p_table > r.num_tables then
    raise exception 'Invalid table number';
  end if;
  if coalesce(trim(p_name), '') = '' or length(p_name) > 80 then
    raise exception 'Please enter your name';
  end if;
  if p_note is not null and length(p_note) > 300 then
    raise exception 'Note is too long';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 50 then
    raise exception 'Your cart is empty';
  end if;

  insert into orders (restaurant_id, table_number, customer_name, note)
  values (r.id, p_table, trim(p_name), nullif(trim(coalesce(p_note, '')), ''))
  returning id into v_order;

  for it in select * from jsonb_array_elements(p_items) loop
    qty := (it ->> 'quantity')::int;
    if qty is null or qty < 1 or qty > 20 then raise exception 'Invalid quantity'; end if;

    select * into mi from menu_items
     where id = (it ->> 'id')::uuid and restaurant_id = r.id and is_available;
    if not found then raise exception 'An item in your cart is no longer available'; end if;

    insert into order_items (order_id, menu_item_id, name, price, quantity)
    values (v_order, mi.id, mi.name, mi.price, qty);
    v_total := v_total + mi.price * qty;
  end loop;

  update orders set total = v_total where id = v_order;
  return v_order;
end $$;

-- Lets a customer follow their order with the (unguessable) order id.
create or replace function public.get_order(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', o.id, 'order_no', o.order_no, 'status', o.status, 'total', o.total,
    'is_paid', o.is_paid,
    'table_number', o.table_number, 'customer_name', o.customer_name,
    'created_at', o.created_at, 'restaurant_name', r.name,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'name', i.name, 'price', i.price, 'quantity', i.quantity))
      from order_items i where i.order_id = o.id), '[]'::jsonb))
  from orders o join restaurants r on r.id = o.restaurant_id
  where o.id = p_id;
$$;

-- A guest's own orders (ids kept on their device), limited to the last 4 hours.
create or replace function public.get_my_orders(p_slug text, p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x ->> 'created_at' desc), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'id', o.id, 'order_no', o.order_no, 'status', o.status, 'total', o.total,
      'is_paid', o.is_paid, 'table_number', o.table_number,
      'customer_name', o.customer_name, 'created_at', o.created_at,
      'restaurant_name', r.name,
      'items', coalesce((select jsonb_agg(jsonb_build_object(
          'name', i.name, 'price', i.price, 'quantity', i.quantity))
        from order_items i where i.order_id = o.id), '[]'::jsonb)) as x
    from orders o join restaurants r on r.id = o.restaurant_id
    where r.slug = p_slug
      and o.id = any (p_ids[1:30])
      and o.created_at > now() - interval '4 hours'
  ) s;
$$;

grant execute on function public.place_order(text, int, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_my_orders(text, uuid[]) to anon, authenticated;
grant execute on function public.get_order(uuid) to anon, authenticated;

-- ───────────────────── Realtime + Storage ─────────────────────

-- Staff order board updates live.
alter publication supabase_realtime add table public.orders;

-- Public bucket for logos and menu photos. Uploads happen server-side with the service key.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
