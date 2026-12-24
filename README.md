# Mashiko Pottery Concept Prototype (Demo)

> **Unofficial Non-Commercial Technical Prototype:** This repository powers an independent, non-commercial e-commerce concept prototype using fictional sample data. It is **not** affiliated with, sponsored by, or endorsed by **益子焼協同組合** (Mashiko-yaki Cooperative Association, owner of Regional Collective Trademark "益子焼" No. 5595844) or any Mashiko artisans or kilns. No real orders, payments, or shipments are processed.

A trilingual (`ja` / `en` / `zh`), multi-role storefront and marketplace concept prototype built with Next.js 16 App Router, Supabase Auth + PostgreSQL, Prisma 7, Cloudflare R2, Tailwind CSS v4, and Redux Toolkit.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Getting Started](#getting-started)
   - [Prerequisites](#prerequisites)
   - [Installation](#installation)
   - [Environment Variables](#environment-variables)
   - [Database Setup](#database-setup)
4. [Scripts](#scripts)
5. [Project Structure](#project-structure)
6. [Internationalization (i18n)](#internationalization-i18n)
7. [Styling & Fonts](#styling--fonts)
8. [Authentication, Authorization & Security](#authentication-authorization--security)
9. [State Management & Cart Persistence](#state-management--cart-persistence)
10. [API & Data Layer](#api--data-layer)
11. [Testing, Linting & Formatting](#testing-linting--formatting)
12. [Deployment](#deployment)
    - [Supabase TLS (Prisma 7 + `pg`)](#supabase-tls-prisma-7--pg)
    - [Vercel Preview Deployments](#vercel-preview-deployments)

---

## Features

- **Multi-Role Storefront:**
  - **Consumers:** Browse trilingual sample catalog & studio profiles (with sorting, studio/glaze filters, multi-currency `JPY`/`USD`/`EUR`/`CNY` display, wishlist favorites, and collector reviews), explore the interactive **Mashiko Pottery Fair Map** (`/fair-map`) and **Glaze Guide** (`/glazes`), toggle Warm Wabi-Sabi light/dark mode, manage cart (guest `localStorage` or authenticated PostgreSQL sync), test simulated checkout (Demo Gateway or Stripe Elements), and view order history (`/orders`) and profile settings.
  - **Admins:** Role-guarded `/admin` workspace and `/api/admin/*` endpoints for potters, products, orders, and monthly payouts management.
  - **Sellers (Potters):** Role-guarded `/seller` workspace for profile, editable inventory, order fulfillment, and payout history management.
- **SEO, Caching & Cost Efficiency:** On-demand + 7-day ISR with cross-locale `revalidateCatalog` invalidation, slimmed catalog payloads, bot-aware `robots.txt` / Vercel WAF, `BreadcrumbList` JSON-LD, and strict `isDraft: false` public catalog filtering.
- **Multi-Locale (`en`, `ja`, `zh`):** Default locale `ja`, localized metadata, per-namespace JSON dictionaries with automated parity tests, and locale-prefixed App Router routes.
- **Authentication Options:** Supabase Auth supporting **Email + Password**, **Magic Link OTP**, password registration, password reset (`/reset-password`), and PKCE/OTP callback handling (`/api/auth/callback`).
- **Security Hardening:**
  - Open-redirect-safe callback parsing (`parseCallbackParam` / `isSafeRelativeCallback`)
  - Server-side page role guards (`requirePageRole`) and API role checks (`assertAdminAccess`, `assertSellerSession`)
  - Allowlisted customer profile & product mutation payloads (`src/lib/user/profilePayload.ts`, `src/lib/catalog/productMutation.ts`) and atomic live stock guards
  - PostgreSQL Row Level Security (`supabase/rls/rls-policies.sql`) with `(select auth.uid())` `InitPlan` optimization and locked-down internal tables
- **Media & Observability:** **Cloudflare R2** (`@aws-sdk/client-s3` + `sharp`) direct uploads with pre-generated `.webp` and 400px `__thumb.webp` thumbnails served directly (`unoptimized` in `SmartImage`), deferred Google Analytics 4 funnel tracking, and Vercel Speed Insights.

---

## Tech Stack

| Layer                   | Technology                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| Framework               | Next.js 16 (App Router), React 19, TypeScript                                                                  |
| Styling & Fonts         | Tailwind CSS v4 (`@tailwindcss/postcss`), CSS-first `@theme`, `next/font/google` (`Inter`, `Playfair_Display`) |
| Internationalization    | `next-intl` v4 (`en`, `ja`, `zh`; default `ja`)                                                                |
| State Management        | Redux Toolkit, `react-redux`                                                                                   |
| Forms & Validation      | `react-hook-form`, `yup`, `@hookform/resolvers`                                                                |
| Auth & Database         | Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`), PostgreSQL, Prisma 7 (`@prisma/adapter-pg`, `pg`)    |
| Media, Maps & Rich Text | Cloudflare R2 (`@aws-sdk/client-s3`, `sharp`), Leaflet, Lexical (`@lexical/react`), `isomorphic-dompurify`     |
| Testing & QA            | Jest, `ts-jest`, Testing Library, Playwright (E2E), ESLint, Prettier, Husky, `lint-staged`, GitHub Actions CI  |

---

## Getting Started

### Prerequisites

- **Node.js** >= 18.18 (LTS recommended)
- **npm** >= 9.x
- **PostgreSQL / Supabase** project

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/damienteo/mashiko-pottery.git
   cd mashiko-pottery
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

   (`postinstall` runs `prisma generate` automatically.)

### Environment Variables

Copy [`.env.example`](.env.example) to `.env.local` (or `.env` / `.env.staging`) and populate the required values:

```env
# Application
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_public_anon_key

# Database
DATABASE_URL=postgresql://username:password@host:5432/database
# Optional PEM certificate for verified TLS in production (see Deployment section)
# DATABASE_CA_CERT=

# Cloudflare R2 Media Storage
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_BUCKET_NAME=your_r2_bucket_name
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
NEXT_PUBLIC_R2_PUBLIC_URL=https://pottery-media.damienteo.com

# Optional Payment & Email Keys
PAYMENT_GATEWAY=demo
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
RESEND_API_KEY=
```

> `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are intentionally public client keys; table access from browser clients is enforced by Supabase PostgreSQL Row Level Security.

> **Supabase Auth Redirect URLs:** Add `http://localhost:3000/api/auth/callback` (and your production `https://<domain>/api/auth/callback`) under **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs** so magic-link, sign-up confirmation, and password-reset links complete PKCE cookie exchange properly.

### Database Setup

Prisma schema and migrations live under `prisma/` (configured in `prisma.config.ts`).

- **Generate Prisma Client:**

  ```bash
  npx prisma generate
  ```

- **Apply RLS Policies:** Run `supabase/rls/rls-policies.sql` against your Supabase Postgres database (via SQL Editor or `psql`) to configure row-level security policies across public and user-owned tables.

- **Start the development server:**

  ```bash
  npm run dev
  # or npm run dev:local / npm run dev:staging
  ```

  Open `http://localhost:3000`.

---

## Scripts

- `npm run dev` — Start Next.js dev server (`dev:local` and `dev:staging` load `.env.local` / `.env.staging`)
- `npm run build` — Build production Next.js bundle
- `npm run start` — Start production Next.js server
- `npm run lint` — Type-check (`tsc --noEmit`) and run ESLint (`eslint '*/**/*.{ts,tsx}' --quiet --fix`)
- `npm run format:check` — Check repository formatting with Prettier
- `npm run prettier-format` — Format TypeScript files with Prettier
- `npm test` — Run the Jest unit test suite (`jest --config jest.config.cjs`)
- `npm run test:e2e` — Run the Playwright E2E test suite (`playwright test`)
- `npm run dev:migrate` / `npm run migrate:staging` / `npm run db:push` / `npm run db:studio` — Prisma migration and inspection commands

---

## Project Structure

```text
/
├── prisma/
│   ├── schema.prisma             # Prisma 7 schema (models & FK indexes)
│   └── migrations/               # SQL migration history
├── supabase/
│   ├── config.toml               # Supabase project configuration
│   └── rls/rls-policies.sql      # Row Level Security policies
├── src/
│   ├── app/
│   │   ├── [locale]/             # Localized App Router pages & layouts
│   │   └── api/                  # Next.js Route Handlers (auth, cart, catalog, admin, seller, user)
│   ├── components/               # UI, layout, form, catalog, and auth loader components
│   ├── i18n/                     # next-intl routing configuration
│   ├── lib/                      # Auth helpers, cart validation, catalog queries, R2 media, Prisma, Supabase
│   ├── locales/                  # Modular translation JSONs under en/, ja/, zh/
│   ├── store/                    # Redux Toolkit store, slices, and localStorage helpers
│   ├── types/                    # Shared TypeScript interfaces
│   └── proxy.ts                  # Next.js 16 proxy entry point (auth cookie refresh + next-intl)
├── tests/                        # Jest unit, locale parity, middleware, auth, catalog, and store tests
├── next.config.ts                # Next.js + next-intl + Cloudflare R2 image configuration
├── next-intl.config.ts           # next-intl request config
├── postcss.config.mjs            # Tailwind CSS v4 PostCSS config
└── prisma.config.ts              # Prisma 7 CLI & datasource configuration
```

---

## Internationalization (i18n)

- **Supported Locales:** `en`, `ja` (default in `src/i18n/routing.ts`), and `zh`.
- **Routing & Proxy:** `src/proxy.ts` integrates `next-intl` middleware with Supabase session refresh (`src/lib/supabase/middleware.ts`), skipping Supabase auth checks on static public catalog routes (`isSessionRequiredPath`) while protecting `/admin`, `/seller`, `/profile`, and refreshing sessions on `/login`, `/register`, and `/reset-password`.
- **Translation Files:** Namespaced JSON files live under `src/locales/{en,ja,zh}/*.json` and are verified for key parity by `tests/locales/parity.test.ts` and `tests/locales/key-parity.test.ts`.

---

## Styling & Fonts

- **Tailwind CSS v4** via CSS-first configuration in `src/app/[locale]/globals.css` and `postcss.config.mjs`.
- **Google Fonts:** `Inter` (`--font-inter`) and `Playfair_Display` (`--font-playfair`) loaded via `next/font/google` in `src/app/[locale]/layout.tsx`.

---

## Authentication, Authorization & Security

- **Sign-In & Registration Flows:**
  - `/[locale]/login` (`LoginClient.tsx`) supports **Password** login (`signInWithPassword`), **Magic Link** (`signInWithOtp`), and **Forgot Password** (`resetPasswordForEmail`), redirecting safely back to the validated `callback` destination.
  - `/[locale]/register/entry` (`RegisterEntryClient.tsx`) supports Password sign-up and Magic Link registration before completing the user's profile at `/[locale]/register/complete-profile`.
  - `/[locale]/reset-password` handles password recovery updates via `supabase.auth.updateUser`.
  - `GET /api/auth/callback` exchanges PKCE `code` (or OTP `token_hash` + `type`) via `@supabase/ssr` to persist HTTP session cookies before redirecting.
- **Role-Based Access Control (RBAC):**
  - `AdminLayout` (`src/app/[locale]/admin/layout.tsx`) and `SellerLayout` (`src/app/[locale]/seller/layout.tsx`) enforce `Role.ADMIN` and `Role.SELLER` on the server via `requirePageRole`.
  - API endpoints enforce `assertAdminAccess` and `assertSellerSession`, and user profile endpoints (`/api/user/create`, `/api/user/update-profile`) allowlist editable profile fields (`src/lib/user/profilePayload.ts`) to prevent privilege escalation.
- **Row Level Security:** Configured in `supabase/rls/rls-policies.sql` across all application tables and `public._prisma_migrations`.

---

## State Management & Cart Persistence

- Redux Toolkit store (`src/store/store.ts`) mounted via `src/app/[locale]/StoreProvider.tsx`.
- **Hybrid Cart Persistence (`cartSlice.ts`, `AuthLoader.tsx`, `/api/cart`):**
  - **Guests:** Cart items persist solely in browser `localStorage` (`mashiko:cart`) and never request `/api/cart`.
  - **Authenticated Users:** `AuthLoader` merges any guest `localStorage` items on login (`mergeCart`), clears `localStorage` once merged, and `cartPersistenceMiddleware` syncs cart actions (`POST` / `PATCH` / `DELETE /api/cart`) with PostgreSQL `CartItem` rows. Signing out resets Redux cart state cleanly.

---

## API & Data Layer

- All server endpoints live under `src/app/api/` (catalog, cart, orders, products, potters, admin, seller, upload signatures, settings, notifications, user profiles, and auth callback).
- Database access uses Prisma 7 with `@prisma/adapter-pg` (`src/lib/prisma.ts`). Core models in `prisma/schema.prisma` include `User`, `Potter`, `Product`, `Order`, `OrderItem`, `CartItem`, `Payout`, `Address`, `Favorite`, `Review`, `Report`, `Inquiry`, `Notification`, `Session`, `UserSettings`, `AuditLog`, `Invoice`, `ReturnRequest`, `RefundTransaction`, `ShippingRate`, and `PromoCode`.

---

## Testing, Linting & Formatting

- **Unit & Integration Tests:** Jest + `ts-jest` + Testing Library under `tests/`. Run with `npm test`.
- **End-to-End Tests:** Playwright specs under `tests/e2e/` covering storefront flows, localization, forms, and auth guards. Run with `npm run test:e2e`.
- **CI Pipeline:** `.github/workflows/ci.yml` runs `lint`, `format:check`, `test`, and `build` on pull requests and pushes to `main`.
- **Linting & Type-Checking:** `npm run lint` (`tsc --noEmit` + ESLint).
- **Formatting:** `npm run format:check` (Prettier). Pre-commit hooks are managed via Husky and `lint-staged`.

---

## Deployment

- **Hosting:** Vercel (Next.js App Router & Route Handlers)
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth

### Supabase TLS (Prisma 7 + `pg`)

With `@prisma/adapter-pg`, `sslmode=require` in `DATABASE_URL` is treated like full certificate verification. If production fails with a self-signed certificate in the chain (Prisma `P1011`), set **`DATABASE_CA_CERT`** on Vercel (Production and Preview) to the PEM from **Supabase → Project Settings → Database → SSL certificate** (paste the PEM as-is, or use `\n` for newlines in a single-line env value). You can then use a normal `DATABASE_URL` with `?sslmode=require` and remove temporary `uselibpqcompat=true` workarounds. Unset `DATABASE_CA_CERT` to roll back to the previous connection-string-only behaviour.

### Vercel Preview & Production Deployments

Both preview and production builds are gated in `vercel.json` (`ignoreCommand`) so frequent PRs and merges don't trigger unnecessary Vercel builds:

- **Production (`main`):** Builds only when the commit/merge message includes `[deploy]`.
- **Preview (other branches / PRs):** Builds only when the commit message includes `[preview]`.

To trigger a production deploy on `main` after merging PRs:

```bash
git commit --allow-empty -m "chore: [deploy]"
git push origin main
```

To trigger a preview build for a PR or branch push:

```bash
git commit --allow-empty -m "chore: [preview]"
git push
```
