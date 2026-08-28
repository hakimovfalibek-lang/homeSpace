# 🛋 HomeSpace — Modern Furniture Marketplace

A full-stack furniture marketplace MVP: customers discover, search, filter, favorite and order
furniture from independent sellers; sellers manage their catalog and orders; admins oversee the
whole marketplace.

## Features

- **Storefront** — landing page, catalog with search / category / price / rating / seller /
  featured filters, 6 sort orders, pagination, product detail pages with galleries & related items
- **Auth** — register / login / logout / me, bcrypt-hashed passwords, JWT in **HttpOnly cookies**,
  role-based access (CUSTOMER · SELLER · ADMIN) enforced server-side
- **Wishlist** — optimistic favorite toggling (`unique(userId, productId)`)
- **Cart** — guest cart in localStorage that **merges into the server cart on login**
  (quantities summed, capped at stock); server-verified prices & stock on every mutation
- **Checkout & orders** — validated shipping form, Cash-on-Delivery payment status flow,
  transactional order creation (verify → price → total → stock decrement → cart clear)
- **Seller dashboard** — stats (products, orders, revenue, pending), product CRUD with image URLs,
  orders containing the seller's items with status controls
- **Admin console** — marketplace metrics, users (role change, delete), sellers, products,
  category CRUD, all orders with status updates
- **Product** — loading skeletons everywhere, error/empty states, toasts, a11y basics, SEO titles,
  responsive from 375px → 1440px

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React · Vite · JavaScript (JSX) · Tailwind CSS · React Router · Axios · TanStack Query · Lucide |
| Backend  | Node.js · Express (ES modules) · Prisma · PostgreSQL · JWT · bcryptjs · Helmet · CORS · express-rate-limit · Zod |
| Deploy   | Vercel (client) · Render (API) · Neon (database) |

## Architecture

```
┌─────────────┐   HTTPS (credentials: cookies)   ┌──────────────┐   Prisma   ┌──────────────┐
│  React SPA  │ ───────────────────────────────▶ │  Express API │ ─────────▶ │  PostgreSQL  │
│  (Vercel)   │   /api/*  →  { success, data }   │  (Render)    │            │  (Neon)      │
└─────────────┘                                  └──────────────┘            └──────────────┘
```

> **Static-preview mode.** When `VITE_API_URL` is not set, the client's transport layer routes
> calls to an in-browser adapter that emulates the exact REST contract on a seeded, persisted
> dataset — so the hosted demo is fully clickable end-to-end. Set `VITE_API_URL` and the *same*
> service code talks to the real API. No UI code ever reads seed data directly.

## Project structure

```
homespace/
├── src/                    ← client workspace (repo root is the Vite app)
│   ├── components/         common/ layout/ products/ forms/
│   ├── pages/              Home, Products, ProductDetails, Login, Register, Cart,
│   │                       Favorites, Checkout, Orders, OrderDetails, Profile,
│   │                       SellerDashboard, AdminDashboard, ErrorPages
│   ├── context/            AuthContext · FavoritesContext · CartContext · ToastContext
│   ├── services/           http transport + auth/product/category/cart/favorite/
│   │                       order/seller/admin services + demo adapter (demo/)
│   ├── routes/             AppRoutes + ProtectedRoute / RoleRoute guards
│   └── utils/              currency, dates, pagination meta, brand images
├── server/                 ← API workspace
│   ├── prisma/             schema.prisma · seed.js
│   ├── src/
│   │   ├── config/         env
│   │   ├── controllers/    auth · product · category · cart · favorite · order · seller · admin
│   │   ├── middleware/     auth (protect/restrictTo) · errorHandler · notFound · validation (Zod)
│   │   ├── routes/         one router per resource + /api/health + /api/sellers
│   │   ├── utils/          jwt · password · pagination · slugify · pricing
│   │   ├── app.js          express + middleware + routes
│   │   └── server.js       env check + listen (uses process.env.PORT for Render)
│   └── tests/              vitest + supertest integration tests
├── .env.example            client env
└── server/.env.example     server env
```

## Getting started

```bash
npm install                 # client deps
cd server && npm install    # API deps
```

### 1 · Database

Create a PostgreSQL database (local or [Neon](https://neon.tech)) and copy the env files:

```bash
cp .env.example .env
cp server/.env.example server/.env
# fill in DATABASE_URL, JWT_SECRET (openssl rand -hex 64), SEED_*_PASSWORD
```

```bash
cd server
npx prisma generate
npx prisma db push          # create tables
npm run db:seed             # 6 categories · 5 sellers · 34 products · admin
```

### 2 · Run

```bash
# terminal 1 — API on :5000
cd server && npm run dev

# terminal 2 — client on :5173
npm run dev
```

Health check: `GET http://localhost:5000/api/health`

Seed credentials (values you set in `server/.env`):

| Role     | Email                |
|----------|----------------------|
| Admin    | `SEED_ADMIN_EMAIL` (default `admin@homespace.com`) |
| Seller   | `nordic@homespace.com` (password: `SEED_SELLER_PASSWORD`) |
| Customer | register your own — or use the demo chips on `/login` in preview mode |

## Environment variables

**Client (`.env`)** — `VITE_API_URL` (unset ⇒ in-browser demo adapter).
**Server (`server/.env`)** — `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `PORT`,
`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_SELLER_PASSWORD`, optional Cloudinary keys
(products store image **URLs** only — never binaries).

## Testing

```bash
cd server
DATABASE_URL=postgres://…/homespace_test JWT_SECRET=x npm test
```

Covers health, register/login (incl. duplicate + weak password), product listing/filtering/search,
authorization boundaries, favorites, cart totals, checkout transaction and validation.

## Production build & deployment

```bash
npm run build               # client → dist/
cd server && npm start      # production API
```

- **Render (API)** — build `npm install && npx prisma generate`, start `npm start`; then run
  `npx prisma db push` and `npm run db:seed` once via the shell.
- **Neon** — put the pooled connection string in `DATABASE_URL`.
- **Vercel (client)** — root directory `.` (this repo's client workspace), env
  `VITE_API_URL=https://YOUR-API.onrender.com/api`; then set the API's
  `CLIENT_URL=https://YOUR-APP.vercel.app` (never `*` — CORS uses credentials).

## API overview

All responses use `{ success, data }` / `{ success: false, message }`.

```
GET    /api/health
POST   /api/auth/register · /login · /logout      GET /api/auth/me · PATCH /api/auth/me
GET    /api/products?search=&category=&minPrice=&maxPrice=&rating=&seller=&featured=&sort=&page=&limit=
GET    /api/products/:slugOrId                    POST/PATCH/DELETE (seller own · admin any)
GET    /api/categories · /:slug                   POST/PATCH/DELETE (admin)
GET    /api/sellers                               (public directory)
GET    /api/favorites                             POST/DELETE /api/favorites/:productId
GET    /api/cart                                  POST /items · /merge · PATCH·DELETE /items/:id · DELETE /
POST   /api/orders                                GET /api/orders · /:id · PATCH /:id/status (seller/admin)
GET    /api/seller/dashboard · /products · /orders
GET    /api/admin/dashboard · /users · /sellers · /products · /orders
PATCH  /api/admin/users/:id                       DELETE /api/admin/users/:id
```

## Security

Helmet · strict CORS (credentials, no wildcards) · rate limiting (global + tight on `/api/auth`) ·
Zod validation on every write · bcrypt(12) · HttpOnly/Secure/SameSite JWT cookie · roles read only
from the database · prices & totals computed server-side · guarded stock decrements inside
transactions · no stack traces in production.

## Future improvements

Real payment provider (Stripe) behind the existing `PaymentStatus` flow · Cloudinary signed
uploads for product images · product reviews · order email notifications · wishlist price-drop
alerts · full-text search (Postgres tsvector) · Playwright E2E suite.
