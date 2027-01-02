-- ═══════════════════════════════════════════════════════════════
--  VOLT — Schéma Neon (PostgreSQL) + catalogue de démarrage
--  Comment l'utiliser :
--    1. Ouvre https://console.neon.tech → ton projet
--    2. Menu "SQL Editor"
--    3. Colle tout ce fichier → Run
--  Le script est relançable sans risque (if not exists / on conflict).
-- ═══════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Réglages uniques (numéro WhatsApp, devise) ─────────────────
create table if not exists settings (
  id int primary key default 1,
  whatsapp_number text not null default '22898606917',
  currency text not null default 'FCFA',
  free_delivery_threshold integer,            -- null = pas de seuil de livraison gratuite
  updated_at timestamptz not null default now(),
  constraint settings_singleton check (id = 1)
);

insert into settings (id, whatsapp_number, currency)
values (1, '22898606917', 'FCFA')
on conflict (id) do nothing;

-- ── Produits ───────────────────────────────────────────────────
create table if not exists products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  color       text not null default '',
  price       integer,                       -- null = « Prix sur demande »
  capacity    text,
  power       text,
  cables      text,
  active      boolean not null default true,
  sort_order  integer not null default 0,
  stock       integer,                          -- null = stock non suivi / illimité
  low_stock_threshold integer not null default 3,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── Photos des produits (URLs : /products/*.jpg ou /api/images/<uuid>) ──
create table if not exists product_photos (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  url         text not null,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists product_photos_product_idx on product_photos(product_id);

-- ── Images uploadées via le tableau de bord (stockées en base64) ──
create table if not exists images (
  id            uuid primary key default gen_random_uuid(),
  content_type  text not null default 'image/jpeg',
  data_base64   text not null,
  size_bytes    integer,
  created_at    timestamptz not null default now()
);

-- ── Administrateurs (le premier compte se crée via /admin) ─────
create table if not exists admin_users (
  id             uuid primary key default gen_random_uuid(),
  email          text not null unique,
  password_hash  text not null,
  created_at     timestamptz not null default now()
);

-- ── Commandes ──────────────────────────────────────────────────
create sequence if not exists order_code_seq;

create table if not exists orders (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  items            jsonb not null default '[]'::jsonb,
  total            integer,
  customer_name    text,
  customer_phone   text,
  customer_address text,
  city             text,                         -- ville / zone de livraison (libellé)
  delivery_zone_id uuid,
  delivery_zone_name text,                       -- instantané du nom de zone
  delivery_fee     integer,                      -- frais de livraison appliqués (null = à confirmer)
  latitude         double precision,
  longitude        double precision,
  delivery_note    text,                         -- instructions / point de repère
  message          text,
  status           text not null default 'nouvelle',
  driver_id        uuid,
  stock_deducted   boolean not null default false,
  created_at       timestamptz not null default now()
);
create index if not exists orders_created_idx on orders(created_at desc);
create index if not exists orders_status_idx on orders(status);

-- ── Mises à jour idempotentes pour les bases déjà créées ────
alter table orders add column if not exists city text;
alter table orders add column if not exists delivery_zone_id uuid;
alter table orders add column if not exists delivery_zone_name text;
alter table orders add column if not exists delivery_fee integer;
alter table orders add column if not exists latitude double precision;
alter table orders add column if not exists longitude double precision;
alter table orders add column if not exists delivery_note text;
alter table orders add column if not exists driver_id uuid;
alter table orders add column if not exists stock_deducted boolean not null default false;
create index if not exists orders_driver_idx on orders(driver_id);
alter table settings add column if not exists free_delivery_threshold integer;
alter table products add column if not exists stock integer;
alter table products add column if not exists low_stock_threshold integer not null default 3;

-- ── Livreurs attitrés (accès mobile restreint) ─────────────
create table if not exists drivers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text,
  pin_hash    text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'orders_driver_id_fkey') then
    alter table orders
      add constraint orders_driver_id_fkey
      foreign key (driver_id) references drivers(id) on delete set null;
  end if;
end $$;

-- ── Zones de livraison et frais ─────────────────────────────
create table if not exists delivery_zones (
  id          uuid primary key default gen_random_uuid(),
  code        text unique,                       -- code stable pour le seed idempotent
  name        text not null,                     -- ex : « Lomé », « Grand Lomé », « Intérieur »
  fee         integer,                           -- FCFA ; null = tarif à confirmer
  sort_order  integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

insert into delivery_zones (code, name, fee, sort_order, active) values
  ('pickup',    'Retrait en boutique',        0,    10, true),
  ('lome',      'Livraison Lomé',             1000, 20, true),
  ('grand-lome','Livraison périphérie Lomé',  2000, 30, true),
  ('interieur', 'Intérieur du Togo (transport)', null, 40, true)
on conflict (code) do nothing;

-- ── Mise à jour automatique de updated_at ──────────────────────
create or replace function volt_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists products_updated_at on products;
create trigger products_updated_at
  before update on products
  for each row execute function volt_set_updated_at();

drop trigger if exists settings_updated_at on settings;
create trigger settings_updated_at
  before update on settings
  for each row execute function volt_set_updated_at();

-- ═══════════════════════════════════════════════════════════════
--  CATALOGUE DE DÉMARRAGE (les 13 produits actuels)
-- ═══════════════════════════════════════════════════════════════

insert into products (slug, name, color, price, capacity, power, cables, sort_order) values
  ('bleu-20w',  'Compacte 20 W',            'Bleu ciel',      null, null,                              '20 W',  'Lightning, USB-C, Micro-USB',            10),
  ('menthe-20w','Afficheur 20 W',           'Menthe',         null, null,                              '20 W',  'Lightning, USB-C, Micro-USB',            20),
  ('creme-20w', 'Carrée Fast Charging',     'Crème',          null, null,                              '20 W',  null,                                    30),
  ('bamd',      'BAMD 4 câbles',            'Crème clair',    null, '10 000 mAh (37 Wh)',             null,    'USB, Lightning, USB-C, Micro-USB',      40),
  ('blanc-3',   'Carrée 3 câbles',          'Blanc',          null, '10 000 mAh',                     null,    'USB, Lightning, Micro-USB',              50),
  ('blanc-4',   'Allongée 4 câbles',        'Blanc',          null, '29 Wh (environ 7 800 mAh)',      null,    'USB, Lightning, USB-C, Micro-USB',      60),
  ('noir-4',    'Afficheur 4 câbles',       'Noir',           null, null,                              null,    'USB, Lightning, USB-C, Micro-USB',      70),
  ('sunbio',    'Écran % (logo Sunbio)',    'Blanc et noir',  null, null,                              null,    null,                                    80),
  ('imo-225',   'IMO 22,5 W',               'Blanc',          null, '10 000 mAh (6 000 mAh nominale)','22,5 W',null,                                    90),
  ('jusvict',   'Écran % (logo JusVict)',   'Blanc et noir',  null, null,                              '22,5 W',null,                                   100),
  ('lilas',     'Carrée grande capacité',   'Lilas',          null, '20 000 mAh (74 Wh)',             null,    null,                                   110),
  ('isido',     'Isido Charger',            'Noir',           null, null,                              null,    null,                                   120),
  ('xiaomi',    'Xiaomi',                   'Bleu pâle',      null, '10 000 mAh',                      null,    null,                                   130)
on conflict (slug) do nothing;

-- ── Photos associées (fichiers livrés dans /public/products) ──
insert into product_photos (product_id, url, sort_order)
select p.id, v.url, v.ord
from (values
  ('bleu-20w',   '/products/bleu-face.jpg',    0),
  ('bleu-20w',   '/products/bleu-dos.jpg',      1),
  ('menthe-20w', '/products/menthe-face.jpg',   0),
  ('menthe-20w', '/products/menthe-dos.jpg',    1),
  ('creme-20w',  '/products/creme-20w.jpg',     0),
  ('bamd',       '/products/bamd.jpg',         0),
  ('blanc-3',    '/products/blanc-3.jpg',       0),
  ('blanc-4',    '/products/blanc-4.jpg',       0),
  ('noir-4',     '/products/noir-face.jpg',     0),
  ('noir-4',     '/products/noir-dos.jpg',      1),
  ('sunbio',     '/products/sunbio.jpg',        0),
  ('imo-225',    '/products/imo.jpg',          0),
  ('jusvict',    '/products/jusvict.jpg',       0),
  ('lilas',      '/products/lilas-face.jpg',    0),
  ('lilas',      '/products/lilas-dos.jpg',     1),
  ('isido',      '/products/isido.jpg',         0),
  ('xiaomi',     '/products/xiaomi-face.jpg',   0),
  ('xiaomi',     '/products/xiaomi-dos.jpg',    1)
) as v(slug, url, ord)
join products p on p.slug = v.slug
where not exists (
  select 1 from product_photos pp
  where pp.product_id = p.id and pp.url = v.url
);
