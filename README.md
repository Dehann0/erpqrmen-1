# ERP QR Menü — Multi-tenant SaaS

## Routes
- `/` — platform landing
- `/[slug]` — tenant menu (e.g. `/grandera`)

## Env
Copy `.env.example` → `.env.local` and set Supabase URL + anon key.

## Supabase
1. Run `supabase/restaurant_settings.sql` in the SQL editor (if table missing).
2. Seed a row, e.g. `slug = 'grandera'`, `business_id = 1`, `is_active = true`, `license_end_date` in the future.
3. Products/categories must use the same `business_id`.

## Local
```bash
npm install
npm run dev
```
Open http://localhost:3060/grandera
