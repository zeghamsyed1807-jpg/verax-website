-- ============================================================
-- VERAX — Ultimate Admin Panel setup (2026-12-26)
-- ONE query. Run it ONCE in a NEW query:
--   Supabase Dashboard -> SQL Editor -> New query ->
--   paste this whole file -> Run.
-- Safe to re-run (idempotent). This SUPERSEDES security.sql —
-- do not run security.sql after this.
--
-- What it creates:
--   products, collections, inventory_movements, discounts,
--   reviews, site_content, site_settings, notifications,
--   admin_roles, audit_logs, customer_notes
--   + extra columns on orders (notes, timeline, address, ...)
--   + seed: 6 collections, 12 watches, VERAX10 discount,
--     default website content, Super Administrator role row.
--   + profiles backfill: every existing auth user (incl. the
--     recreated admin) gets a profiles row, so real registered
--     customers show in the panel CRM even with zero orders.
--   NO demo customers/orders/reviews are seeded anywhere.
--
-- Security model (Row Level Security on EVERY table):
--   * Public (anon) may READ only: published products,
--     published collections, published site content,
--     approved reviews. Nothing else.
--   * Signed-in clients: only their own profile / orders.
--   * Admin (zeghamsyed1807@gmail.com): full panel access.
--   * No anonymous writes. No allow-all policies.
--   * Audit logs: admin can read + insert, never edit/delete.
-- Admin login stays email + password only (owner decision
-- 2026-12-25 — no MFA gate in code or database).
-- ============================================================

-- ---------- admin helper ----------
create or replace function public.is_verax_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'zeghamsyed1807@gmail.com'
$$;

-- ---------- updated_at helper ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- BASE TABLES (profiles + orders) — created if missing,
-- then BACKFILLED so real customers always show in the CRM.
-- ============================================================
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  full_name  text,
  phone      text,
  boutique   text default 'Geneva Atelier',
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email      text;
alter table public.profiles add column if not exists full_name  text;
alter table public.profiles add column if not exists phone      text;
alter table public.profiles add column if not exists boutique   text default 'Geneva Atelier';
alter table public.profiles add column if not exists created_at timestamptz not null default now();

create table if not exists public.orders (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  order_number text unique,
  items        jsonb not null default '[]'::jsonb,
  total        numeric(12,2) not null default 0,
  status       text not null default 'Pending',
  payment      text,
  created_at   timestamptz not null default now()
);
create index if not exists orders_user_id_idx    on public.orders (user_id);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- signup trigger: every new auth user gets a profile row
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when coalesce(public.profiles.full_name,'') = ''
                         then excluded.full_name
                         else public.profiles.full_name end;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- BACKFILL: profiles for EVERY existing auth user (including an
-- admin account recreated in the dashboard after setup.sql ran).
-- This is why real customers now appear in Customers / CRM.
insert into public.profiles (id, email, full_name, created_at)
select u.id, u.email,
       coalesce(u.raw_user_meta_data ->> 'full_name', ''),
       coalesce(u.created_at, now())
from auth.users u
on conflict (id) do update
  set email = excluded.email,
      full_name = case when coalesce(public.profiles.full_name,'') = ''
                       then excluded.full_name
                       else public.profiles.full_name end;

-- ============================================================
-- TABLES
-- ============================================================

create table if not exists public.collections (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  tagline    text default '',
  sort_order int  not null default 0,
  published  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  sku           text unique not null,
  name          text not null,
  collection    text not null default 'obsidian',
  description   text default '',
  price         numeric(12,2) not null default 0,
  old_price     numeric(12,2),
  stock         int not null default 0,
  reserved      int not null default 0,
  sold          int not null default 0,
  badge         text default '',
  featured      boolean not null default false,
  is_new        boolean not null default false,
  published     boolean not null default true,
  archived      boolean not null default false,
  image_url     text default '',
  dial          text default '#0B0C10',
  case_tone     text default '#2A2D36',
  strap         text default '#101116',
  accent        text default '#D6B46A',
  rating        numeric(2,1) not null default 0, -- 0 = no real reviews yet
  reviews_count int not null default 0,
  specs         jsonb not null default '{}'::jsonb,
  seo           jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists products_collection_idx on public.products (collection);
create index if not exists products_published_idx  on public.products (published, archived);

create table if not exists public.inventory_movements (
  id          uuid primary key default gen_random_uuid(),
  product_slug text not null,
  sku         text default '',
  change      int not null,
  reason      text default '',
  stock_after int,
  created_by  text default '',
  created_at  timestamptz not null default now()
);
create index if not exists inv_mov_product_idx on public.inventory_movements (product_slug, created_at desc);

-- orders base table ensured above — expand it safely
alter table public.orders add column if not exists customer_name    text;
alter table public.orders add column if not exists customer_email   text;
alter table public.orders add column if not exists phone            text;
alter table public.orders add column if not exists shipping_address text;
alter table public.orders add column if not exists notes            text default '';
alter table public.orders add column if not exists timeline         jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists discount_code    text;
alter table public.orders add column if not exists subtotal         numeric(12,2);
alter table public.orders add column if not exists shipping         numeric(12,2) default 0;
alter table public.orders add column if not exists tax              numeric(12,2) default 0;
alter table public.orders add column if not exists refund_status    text default '';
alter table public.orders add column if not exists payment_status   text not null default 'Pending'; -- Pending | Paid | Unpaid | Refunded
alter table public.orders add column if not exists shipping_method  text;
alter table public.orders add column if not exists transaction_id   text;
alter table public.orders add column if not exists payment_verified_at timestamptz;
alter table public.orders add column if not exists payment_verified_by text;
alter table public.orders add column if not exists updated_at       timestamptz not null default now();

create table if not exists public.customer_notes (
  id             uuid primary key default gen_random_uuid(),
  customer_email text unique not null,
  notes          text default '',
  tags           jsonb not null default '[]'::jsonb,
  segment        text default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.discounts (
  id           uuid primary key default gen_random_uuid(),
  code         text unique not null,
  kind         text not null default 'percent',   -- percent | fixed
  value        numeric(12,2) not null default 0,
  min_order    numeric(12,2) not null default 0,
  usage_limit  int,
  used_count   int not null default 0,
  expires_at   timestamptz,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.reviews (
  id            uuid primary key default gen_random_uuid(),
  product_slug  text not null,
  customer_name text default '',
  rating        int not null default 5 check (rating between 1 and 5),
  title         text default '',
  body          text default '',
  status        text not null default 'pending',  -- pending | approved | rejected
  featured      boolean not null default false,
  reported      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists reviews_status_idx on public.reviews (status, created_at desc);

create table if not exists public.site_content (
  key        text primary key,          -- announcement | hero | story | footer | contact | nav | featured
  value      jsonb not null default '{}'::jsonb,
  published  boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key        text primary key,          -- store | shipping | tax | email | seo
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'info',  -- order | customer | stock | review | security | info
  title      text not null,
  body       text default '',
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_read_idx on public.notifications (is_read, created_at desc);

create table if not exists public.admin_roles (
  email       text primary key,
  role        text not null default 'Administrator',
  permissions jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_email text default '',
  action      text not null,
  entity      text default '',
  entity_id   text default '',
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['collections','products','customer_notes','discounts',
                           'reviews','site_content','site_settings','admin_roles','orders']
  loop
    execute format('drop trigger if exists touch_%s on public.%I', t, t);
    execute format('create trigger touch_%s before update on public.%I
                    for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- ---------- audit trigger: products / orders / site content ----------
create or replace function public.log_verax_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (actor_email, action, entity, entity_id, detail)
  values (
    coalesce(auth.jwt() ->> 'email', 'system'),
    lower(tg_op),
    tg_table_name,
    coalesce((case when tg_op = 'DELETE' then old.id::text else new.id::text end), ''),
    jsonb_build_object('table', tg_table_name, 'op', tg_op,
      'old_status', case when tg_op = 'INSERT' then null else to_jsonb(old) ->> 'status' end,
      'new_status', case when tg_op = 'DELETE' then null else to_jsonb(new) ->> 'status' end,
      'old_payment_status', case when tg_op = 'INSERT' then null else to_jsonb(old) ->> 'payment_status' end,
      'new_payment_status', case when tg_op = 'DELETE' then null else to_jsonb(new) ->> 'payment_status' end)
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
exception when others then
  -- auditing must never block the real write
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

-- site_content has a text key, not uuid id: separate logger
create or replace function public.log_verax_content_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (actor_email, action, entity, entity_id, detail)
  values (
    coalesce(auth.jwt() ->> 'email', 'system'),
    lower(tg_op), 'site_content',
    coalesce((case when tg_op = 'DELETE' then old.key else new.key end), ''),
    jsonb_build_object('table', 'site_content', 'op', tg_op)
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
exception when others then
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists audit_products on public.products;
create trigger audit_products after insert or update or delete on public.products
  for each row execute function public.log_verax_audit();
drop trigger if exists audit_orders on public.orders;
create trigger audit_orders after insert or update or delete on public.orders
  for each row execute function public.log_verax_audit();
drop trigger if exists audit_site_content on public.site_content;
create trigger audit_site_content after insert or update or delete on public.site_content
  for each row execute function public.log_verax_content_audit();


-- ============================================================
-- STRICT PAYMENT RULES (database-enforced, not just UI)
--  * A customer can NEVER mark their own order Paid/Confirmed:
--    inserts by non-admins are forced to Pending/Pending, and
--    non-admin updates to status/payment_status/total are refused
--    (RLS already gives clients no UPDATE policy on orders).
--  * Bank Transfer / JazzCash / Easypaisa orders must carry a
--    transaction ID (payment proof reference) from the customer.
--  * An order can move to Confirmed/Processing/Shipped/Delivered
--    only after payment_status = 'Paid' — Cash on Delivery is the
--    single labelled exception.
--  * Order totals are recomputed from the products table prices
--    on customer insert; a tampered total is rejected. Items that
--    are not catalogue products (e.g. custom studio pieces) skip
--    this check — that limit is documented, not hidden.
--  * Duplicate transaction IDs: unique partial index below, plus
--    a warning in the admin panel.
-- ============================================================
create or replace function public.enforce_verax_order_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin boolean := public.is_verax_admin();
  v_subtotal numeric := 0;
  v_item jsonb;
  v_price numeric;
  v_expected numeric;
  v_all_known boolean := true;
begin
  if tg_op = 'INSERT' then
    if not v_admin then
      new.status := 'Pending';
      new.payment_status := 'Pending';
      new.refund_status := '';
      new.payment_verified_at := null;
      new.payment_verified_by := null;
      if coalesce(new.payment, '') in ('Bank Transfer', 'JazzCash', 'Easypaisa')
         and coalesce(trim(new.transaction_id), '') = '' then
        raise exception 'A transaction ID is required for % payment.', new.payment;
      end if;
      -- recompute the total from catalogue prices
      if jsonb_typeof(new.items) = 'array' then
        for v_item in select * from jsonb_array_elements(new.items)
        loop
          select price into v_price from public.products
           where slug = coalesce(v_item ->> 'id', v_item ->> 'slug');
          if v_price is null then
            v_all_known := false;
          else
            v_subtotal := v_subtotal + v_price * greatest(coalesce((v_item ->> 'qty')::int, 1), 1);
          end if;
        end loop;
        if v_all_known and v_subtotal > 0 then
          v_expected := round(v_subtotal *
            (case when upper(coalesce(new.discount_code, '')) = 'VERAX10' then 0.90 else 1 end))
            + coalesce(new.shipping, 0);
          if abs(coalesce(new.total, 0) - v_expected) > 1 then
            raise exception 'Order total does not match catalogue prices.';
          end if;
          new.subtotal := v_subtotal;
        end if;
      end if;
    end if;
  elsif tg_op = 'UPDATE' then
    if not v_admin then
      if new.status is distinct from old.status
         or new.payment_status is distinct from old.payment_status
         or new.total is distinct from old.total
         or new.user_id is distinct from old.user_id then
        raise exception 'Only the atelier admin can change order status, payment status or totals.';
      end if;
    end if;
    -- no confirmation before verified payment (COD excepted)
    if new.status in ('Confirmed', 'Processing', 'Shipped', 'Delivered')
       and coalesce(new.payment_status, 'Pending') <> 'Paid'
       and coalesce(new.payment, '') <> 'Cash on Delivery' then
      raise exception 'Payment must be verified (Paid) before this order can be %.', new.status;
    end if;
    if new.payment_status = 'Paid' and old.payment_status is distinct from 'Paid' then
      new.payment_verified_at := now();
      new.payment_verified_by := coalesce(auth.jwt() ->> 'email', 'admin');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_order_rules on public.orders;
create trigger enforce_order_rules
  before insert or update on public.orders
  for each row execute function public.enforce_verax_order_rules();

-- duplicate payment-proof protection (safe if old duplicates exist:
-- index creation is skipped with a notice, panel still warns)
do $$
begin
  create unique index if not exists orders_transaction_id_unique
    on public.orders (lower(trim(transaction_id)))
    where transaction_id is not null and trim(transaction_id) <> '';
exception when others then
  raise notice 'orders_transaction_id_unique not created (existing duplicates?): %', sqlerrm;
end $$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.collections         enable row level security;
alter table public.products            enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.customer_notes      enable row level security;
alter table public.discounts           enable row level security;
alter table public.reviews             enable row level security;
alter table public.site_content        enable row level security;
alter table public.site_settings       enable row level security;
alter table public.notifications       enable row level security;
alter table public.admin_roles         enable row level security;
alter table public.audit_logs          enable row level security;
alter table public.profiles            enable row level security;
alter table public.orders              enable row level security;

-- ----- public read: only what the storefront truly needs -----
drop policy if exists "collections_public_read" on public.collections;
create policy "collections_public_read" on public.collections
  for select to anon, authenticated
  using (published = true);

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (published = true and archived = false);

drop policy if exists "site_content_public_read" on public.site_content;
create policy "site_content_public_read" on public.site_content
  for select to anon, authenticated
  using (published = true);

drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews
  for select to anon, authenticated
  using (status = 'approved');

-- ----- admin full access (panel tables) -----
do $$
declare t text;
begin
  foreach t in array array['collections','products','inventory_movements',
                           'customer_notes','discounts','reviews','site_content',
                           'site_settings','notifications','admin_roles']
  loop
    execute format('drop policy if exists "%s_admin_all" on public.%I', t, t);
    execute format('create policy "%s_admin_all" on public.%I
                    for all to authenticated
                    using (public.is_verax_admin())
                    with check (public.is_verax_admin())', t, t);
  end loop;
end $$;

-- ----- audit logs: admin reads + inserts, nobody edits/deletes -----
drop policy if exists "audit_logs_admin_read"   on public.audit_logs;
drop policy if exists "audit_logs_admin_insert" on public.audit_logs;
create policy "audit_logs_admin_read" on public.audit_logs
  for select to authenticated
  using (public.is_verax_admin());
create policy "audit_logs_admin_insert" on public.audit_logs
  for insert to authenticated
  with check (public.is_verax_admin());

-- ----- profiles / orders: own rows for clients, all for admin -----
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_admin_all"  on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using (public.is_verax_admin()) with check (public.is_verax_admin());

drop policy if exists "orders_select_own" on public.orders;
drop policy if exists "orders_insert_own" on public.orders;
drop policy if exists "orders_admin_all"  on public.orders;
create policy "orders_select_own" on public.orders
  for select to authenticated using (auth.uid() = user_id);
create policy "orders_insert_own" on public.orders
  for insert to authenticated with check (auth.uid() = user_id);
create policy "orders_admin_all" on public.orders
  for all to authenticated
  using (public.is_verax_admin()) with check (public.is_verax_admin());

-- ----- grants (RLS above decides which rows are visible) -----
revoke all on public.collections, public.products, public.inventory_movements,
  public.customer_notes, public.discounts, public.reviews, public.site_content,
  public.site_settings, public.notifications, public.admin_roles,
  public.audit_logs, public.profiles, public.orders from anon;

grant select on public.collections, public.products, public.site_content,
  public.reviews to anon;

grant select, insert, update, delete on public.collections, public.products,
  public.inventory_movements, public.customer_notes, public.discounts,
  public.reviews, public.site_content, public.site_settings,
  public.notifications, public.admin_roles, public.profiles, public.orders
  to authenticated;
grant select, insert on public.audit_logs to authenticated;

grant all on public.collections, public.products, public.inventory_movements,
  public.customer_notes, public.discounts, public.reviews, public.site_content,
  public.site_settings, public.notifications, public.admin_roles,
  public.audit_logs, public.profiles, public.orders to service_role;

-- ============================================================
-- SEED DATA (safe to re-run: existing rows are kept, not reset)
-- ============================================================
insert into public.collections (slug, name, tagline, sort_order) values
  ('obsidian',    'The Obsidian Collection',    'Black ceramic. Absolute presence.',        1),
  ('chronograph', 'The Chronograph Collection', 'Precision measured in heartbeats.',        2),
  ('skeleton',    'The Skeleton Collection',    'The movement, laid bare.',                 3),
  ('titanium',    'The Titanium Collection',    'Aerospace metal, feather weight.',         4),
  ('heritage',    'The Heritage Collection',    'Classical codes, future engineering.',     5),
  ('limited',     'The Limited Edition',        'Numbered pieces. Never repeated.',         6)
on conflict (slug) do nothing;

insert into public.products
  (slug, sku, name, collection, description, price, old_price, stock, badge,
   featured, is_new, dial, case_tone, strap, accent, rating, reviews_count, specs)
values
  ('obsidian-one','VX-OB01','Obsidian One','obsidian','A monolith of black ceramic and champagne gold. The watch that started the VERAX universe.',18400,null,14,'Signature',true,false,'#0B0C10','#2A2D36','#101116','#D6B46A',0,0,'{"Movement":"VX-900 automatic","Case":"42mm black ceramic","Crystal":"Sapphire, double AR","Water":"100m","Reserve":"72 hours","Frequency":"28,800 vph"}'),
  ('noir-chronograph','VX-CH07','Noir Chronograph','chronograph','A flyback chronograph with ice-blue mechanical detailing and a column-wheel heart.',22750,25900,9,'Best Seller',true,false,'#10131B','#3A3E4A','#17130E','#8CEBFF',0,0,'{"Movement":"VX-710 flyback chrono","Case":"43mm graphite steel","Crystal":"Sapphire, double AR","Water":"100m","Reserve":"65 hours","Frequency":"28,800 vph"}'),
  ('skeleton-prime','VX-SK03','Skeleton Prime','skeleton','Every bridge hand-bevelled, every gear visible. 214 components in open architecture.',31200,null,6,'New Arrival',false,true,'#14100A','#D6B46A','#1C150C','#EBD29A',0,0,'{"Movement":"VX-214 skeleton","Case":"41mm champagne gold","Crystal":"Sapphire front & back","Water":"50m","Reserve":"80 hours","Frequency":"21,600 vph"}'),
  ('titanium-abyss','VX-TI11','Titanium Abyss','titanium','Grade-5 titanium rated to 300 metres, finished like liquid metal.',19800,null,21,'',false,false,'#0A1620','#9AA1AD','#0E1A24','#8CEBFF',0,0,'{"Movement":"VX-880 automatic","Case":"44mm grade-5 titanium","Crystal":"Sapphire, double AR","Water":"300m","Reserve":"72 hours","Frequency":"28,800 vph"}'),
  ('heritage-1962','VX-HE62','Heritage 1962','heritage','Warm ivory lacquer, gilt markers and a hand-wound calibre in the classical manner.',14600,null,18,'',false,false,'#F1EDE3','#D6B46A','#3A2415','#8A6D33',0,0,'{"Movement":"VX-620 hand-wound","Case":"39mm champagne gold","Crystal":"Domed sapphire","Water":"50m","Reserve":"60 hours","Frequency":"21,600 vph"}'),
  ('aurum-tourbillon','VX-LTD01','Aurum Tourbillon','limited','A flying tourbillon suspended in gold. Eighty-eight pieces, each numbered by hand.',68500,null,3,'Limited · 88 Pieces',true,false,'#171106','#D6B46A','#120D06','#EBD29A',0,0,'{"Movement":"VX-100 flying tourbillon","Case":"42mm champagne gold","Crystal":"Sapphire front & back","Water":"30m","Reserve":"96 hours","Frequency":"21,600 vph"}'),
  ('obsidian-gmt','VX-OB09','Obsidian GMT','obsidian','Two time zones, one black ceramic monolith, an ice-blue GMT hand.',21300,null,12,'',false,false,'#0D0E13','#23262F','#0C0D11','#8CEBFF',0,0,'{"Movement":"VX-905 GMT automatic","Case":"42mm black ceramic","Crystal":"Sapphire, double AR","Water":"100m","Reserve":"72 hours","Frequency":"28,800 vph"}'),
  ('veloce-racing','VX-CH12','Veloce Racing','chronograph','A tachymeter chronograph tuned like a racing instrument.',16950,null,16,'',false,false,'#160F0A','#C4C8D0','#241207','#D6B46A',0,0,'{"Movement":"VX-712 chronograph","Case":"42mm titanium steel","Crystal":"Sapphire, double AR","Water":"100m","Reserve":"60 hours","Frequency":"28,800 vph"}'),
  ('phantom-skeleton','VX-SK08','Phantom Skeleton','skeleton','Anthracite bridges, ice-blue jewels, a movement floating in darkness.',35400,null,5,'New Arrival',false,true,'#0A0D12','#3A3E4A','#0B0C10','#8CEBFF',0,0,'{"Movement":"VX-218 skeleton","Case":"42mm anthracite steel","Crystal":"Sapphire front & back","Water":"50m","Reserve":"80 hours","Frequency":"21,600 vph"}'),
  ('titanium-solstice','VX-TI04','Titanium Solstice','titanium','Brushed titanium against a molten-gold dial. Light, warm, exact.',17200,null,19,'',false,false,'#1A1408','#AEB4BE','#201809','#D6B46A',0,0,'{"Movement":"VX-860 automatic","Case":"41mm grade-5 titanium","Crystal":"Sapphire, double AR","Water":"100m","Reserve":"70 hours","Frequency":"28,800 vph"}'),
  ('heritage-ivory','VX-HE71','Heritage Ivory','heritage','Ivory, silver and restraint — the dress watch, re-engineered.',12900,14800,24,'',false,false,'#EFE7D6','#C4C8D0','#2A1B10','#8A6D33',0,0,'{"Movement":"VX-640 automatic","Case":"38mm polished steel","Crystal":"Domed sapphire","Water":"50m","Reserve":"64 hours","Frequency":"28,800 vph"}'),
  ('eclipse-limited','VX-LTD02','Eclipse No. 9','limited','A moonphase that tracks the eclipse cycle. Ninety-nine pieces only.',49900,null,2,'Limited · 99 Pieces',false,false,'#07080C','#1E2129','#08090C','#8CEBFF',0,0,'{"Movement":"VX-990 moonphase","Case":"43mm black ceramic","Crystal":"Sapphire front & back","Water":"50m","Reserve":"84 hours","Frequency":"21,600 vph"}')
on conflict (slug) do nothing;

insert into public.discounts (code, kind, value, min_order, active)
values ('VERAX10', 'percent', 10, 0, true)
on conflict (code) do nothing;

insert into public.site_content (key, value, published) values
  ('announcement', '{"enabled":false,"text":"Private previews now open for the Limited Edition.","linkText":"Discover","link":"collections.html?c=limited"}', true),
  ('hero',         '{"eyebrow":"VERAX GENEVE — ENGINEERED BEYOND TIME","lead":"Time, re-engineered as mechanical art.","ctaText":"Explore the Collection","ctaLink":"collections.html"}', true),
  ('story',        '{"heading":"The Maison","text":"Futuristic Swiss watchmaking. Mechanical art, engineered beyond time in our Geneva atelier."}', true),
  ('footer',       '{"text":"Futuristic Swiss watchmaking. Mechanical art, engineered beyond time in our Geneva atelier."}', true),
  ('contact',      '{"email":"","phone":"","address":"Geneva Atelier"}', true),
  ('featured',     '{"productSlug":"aurum-tourbillon"}', true),
  ('nav',          '{"collections":"Collections","studio":"Custom Studio","lab":"Engineering Lab","story":"Our Story"}', true),
  ('payment',      '{"bank":"","jazzcash":"","easypaisa":"","cod":"Pay in cash when your piece is delivered."}', true)
on conflict (key) do nothing;

insert into public.site_settings (key, value) values
  ('store',    '{"currency":"USD","maintenance":false,"lowStockThreshold":5}'),
  ('shipping', '{"flatRate":0,"freeAbove":0}'),
  ('tax',      '{"ratePercent":0}'),
  ('email',    '{"orderNotifications":true,"lowStockAlerts":true}'),
  ('seo',      '{"title":"VERAX Geneve — Engineered Beyond Time","description":"Premium Swiss-futuristic luxury watches."}')
on conflict (key) do nothing;

insert into public.admin_roles (email, role, permissions)
values ('zeghamsyed1807@gmail.com', 'Super Administrator',
        '{"view":true,"create":true,"edit":true,"delete":true,"approve":true,"export":true}')
on conflict (email) do nothing;

-- ============================================================
-- CHECK — expected result after a first successful run:
--   products = 12, collections = 6, discounts >= 1,
--   site_content >= 8, site_settings >= 5, admin_roles >= 1,
--   profiles >= 1 (one row per registered user, incl. admin),
--   and every table below shows rls_enabled = true.
-- ============================================================
select 'products' as table_name, count(*) as rows from public.products
union all select 'collections', count(*) from public.collections
union all select 'discounts', count(*) from public.discounts
union all select 'site_content', count(*) from public.site_content
union all select 'site_settings', count(*) from public.site_settings
union all select 'admin_roles', count(*) from public.admin_roles
union all select 'orders', count(*) from public.orders
union all select 'profiles', count(*) from public.profiles;

select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('products','collections','inventory_movements','discounts',
                  'reviews','site_content','site_settings','notifications',
                  'admin_roles','audit_logs','customer_notes','profiles','orders')
order by relname;
