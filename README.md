# HomeSpace — Modern Furniture Marketplace

All project code lives in a single folder: **[`homespace/`](./homespace)**

```
homespace/
├── client/        React + Vite + Tailwind storefront, seller & admin dashboards
├── server/        Express + Prisma + PostgreSQL API (auth, products, cart, orders…)
├── package.json   monorepo root (npm workspaces)
├── .env.example   client env (VITE_API_URL)
├── .gitignore
└── README.md      ← full documentation: setup, seed, API, security, deployment
```

## Quick start

```bash
cd homespace
npm install --workspaces

# API + database
cp .env.example .env
cp server/.env.example server/.env   # set DATABASE_URL, JWT_SECRET, SEED_*_PASSWORD
cd server && npx prisma generate && npx prisma db push && npm run db:seed && cd ..

# run client (:5173) + API (:5000) together
npm run dev
```

Health check: `GET http://localhost:5000/api/health`

> The repo root only contains the static-preview build shell; when `VITE_API_URL`
> is unset the client runs on a built-in in-browser API adapter so the preview is
> fully interactive (accounts, carts and orders persist in the browser). Point
> `VITE_API_URL` at the Express API and the same code runs against PostgreSQL.

See **[`homespace/README.md`](./homespace/README.md)** for the complete guide —
features, architecture, environment variables, seeding, testing and deployment
(Neon + Render + Vercel).
