# Tap Tap

Multi-restaurant table ordering. Next.js (App Router) + Supabase + Tailwind.

| Who | Where | What |
|---|---|---|
| Superadmin | `/superadmin` | Add / edit / disable restaurants, set logo + brand colour + table count, create the restaurant's login |
| Restaurant staff | `/admin` | Live orders board, menu management, printable table QR codes |
| Customer | `/r/<slug>?table=5` | Browse menu, order, track status. No login, no online payment (INR, pay at the restaurant) |

## Setup

1. Create a Supabase project.
2. Supabase → SQL Editor → paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. `cp .env.example .env.local` and fill in the URL, publishable key and secret key (Project Settings → API).
4. `npm run create-superadmin -- you@example.com 'a-strong-password'`
5. `npm run dev`, open http://localhost:3000/login.

## How it's secured

- Every table has Row Level Security. Staff only see rows for their own `restaurant_id`.
- Customers never write to tables directly: `place_order()` is a SQL function that reads prices from `menu_items` itself.
- The secret key is used only in server code (`src/lib/supabase/admin.ts`) after the caller's role is checked.
