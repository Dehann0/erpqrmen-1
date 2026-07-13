-- ============================================================
-- ZORUNLU: Bunu debox-sync SQL Editor'da ÇALIŞTIR
-- Table Editor'da satır görünür ama site bulamaz = RLS kapalı/politika yok
-- ============================================================

-- 1) restaurant_settings
alter table public.restaurant_settings enable row level security;

drop policy if exists "Public read restaurant_settings" on public.restaurant_settings;
drop policy if exists "anon read restaurant_settings" on public.restaurant_settings;
drop policy if exists "Enable read access for all users" on public.restaurant_settings;

create policy "Public read restaurant_settings"
on public.restaurant_settings
for select
to anon, authenticated
using (true);

-- 2) products
alter table public.products enable row level security;

drop policy if exists "Public read products" on public.products;
drop policy if exists "anon read products" on public.products;

create policy "Public read products"
on public.products
for select
to anon, authenticated
using (true);

-- 3) categories
alter table public.categories enable row level security;

drop policy if exists "Public read categories" on public.categories;
drop policy if exists "anon read categories" on public.categories;

create policy "Public read categories"
on public.categories
for select
to anon, authenticated
using (true);

-- 4) Kontrol: bu sorgu satır döndürmeli
-- select slug, business_id, restaurant_name from restaurant_settings where slug = 'tamara-han-sofrasi';
