-- Run this in the SAME Supabase project that Netlify points to
-- (Project Settings → API → Project URL must match NEXT_PUBLIC_SUPABASE_URL).

insert into public.restaurant_settings (
  business_id,
  slug,
  restaurant_name,
  is_active,
  license_end_date,
  primary_color,
  secondary_color
)
values (
  '1',
  'tamara-han-sofrasi',
  'Tamara Han Sofrası',
  true,
  '2027-12-31',
  '#4c7a70',
  '#4A5D4E'
)
on conflict (slug) do update set
  business_id = excluded.business_id,
  restaurant_name = excluded.restaurant_name,
  is_active = excluded.is_active,
  license_end_date = excluded.license_end_date;
