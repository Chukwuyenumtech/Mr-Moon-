# Mr Moon — Crypto Exchange

A full-stack crypto exchange platform for Nigerian users to deposit BTC, ETH, and USDT and see live Naira values powered by the Binance public API.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port assigned by workflow)
- `pnpm --filter @workspace/mr-moon run dev` — run the frontend (port assigned by workflow)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned by Replit)
- Required env: `JWT_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, wouter routing, TanStack Query
- API: Express 5 with JWT authentication
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Live prices: Binance public API (no API key required)
- Payments: NOWPayments iframe integration

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle DB schema (users, transactions tables)
- `artifacts/api-server/src/routes/` — Express routes (auth, prices, transactions, admin)
- `artifacts/api-server/src/middlewares/auth.ts` — JWT auth middleware
- `artifacts/mr-moon/src/` — React frontend

## Architecture decisions

- JWT-based auth (no Supabase dependency — avoids external service setup complexity)
- Binance public API endpoints used for live BTC/ETH/USDT prices — no API key needed
- NOWPayments iframe embedded on deposit page for actual crypto payments
- Admin role stored in DB — first user or manually promoted via DB query
- All prices computed server-side: crypto × usdNgnRate = NGN value

## Product

- User registration and login with JWT sessions
- Live BTC, ETH, USDT prices in Naira (fetched from Binance)
- Deposit crypto page with NOWPayments iframe + transaction recording
- Transaction history with status tracking (pending/completed/failed)
- Admin dashboard with user management and transaction status updates
- Mobile-responsive dark space-themed UI

## User preferences

- App name: Mr Moon
- Dark mode always on
- Space/moon aesthetic with glassmorphism cards and glowing effects
- Mobile responsive (Android phones)
- Crypto support: BTC, ETH, USDT
- Currency: Nigerian Naira (NGN)

## Gotchas

- JWT_SECRET env var must be set before starting the API server
- To promote a user to admin: `UPDATE users SET role = 'admin' WHERE email = 'your@email.com';`
- Binance USDTNGN endpoint gives the NGN rate — multiplied by crypto USDT price = NGN value
- Run codegen before using updated types: `pnpm --filter @workspace/api-spec run codegen`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
