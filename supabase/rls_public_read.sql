-- Allow public (anon) menu clients to read restaurant settings by slug.
-- Run once in Supabase SQL editor on the SAME project Netlify uses.

alter table public.restaurant_settings enable row level security;

drop policy if exists "Public read restaurant_settings" on public.restaurant_settings;
create policy "Public read restaurant_settings"
  on public.restaurant_settings
  for select
  to anon, authenticated
  using (true);

-- Products / categories (adjust if policies already exist)
alter table public.products enable row level security;
drop policy if exists "Public read products" on public.products;
create policy "Public read products"
  on public.products
  for select
  to anon, authenticated
  using (true);

alter table public.categories enable row level security;
drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);
