# Mashiko Pottery — Speed Optimization Plan

_Based on live production measurements of `https://www.mashiko-pottery.com` (`1280×800`) and repository audit on 2026-12-01._

---

## Live Production Baseline (`1280×800`)

| Route              | Edge Cache     | `commit` (TTFB) | `DOMContentLoaded` |    `Load`    | Post-Load API Calls                                                   |
| :----------------- | :------------- | :-------------: | :----------------: | :----------: | :-------------------------------------------------------------------- |
| `/en`              | `HIT`          |   305–475 ms    |    416–1589 ms     | 563–2576 ms  | `profile` (2.3s), `cart` (2.4s)                                       |
| `/ja`              | `PRERENDER`    |   630–763 ms    |    872–1019 ms     | 1854–2005 ms | `profile` (2.6s), `cart` (2.7s)                                       |
| `/en/products`     | `PRERENDER`    |   618–782 ms    |    1043–1666 ms    | 2123–2602 ms | `profile` (1.6s), `cart` (1.8s)                                       |
| `/en/products/723` | `MISS` → `HIT` |     221 ms      |    327–1139 ms     | 971–2124 ms  | `reviews` (1.7s), `favorites` (2.3s), `cart` (2.4s), `profile` (2.5s) |
| `/en/potters`      | `PRERENDER`    |   435–807 ms    |    621–1442 ms     | 1675–2419 ms | `profile` (1.5s), `cart` (1.6s)                                       |

---

## Phase 1: High-Impact Quick Wins (LCP & Waterfall Elimination)

1. **Fix Above-the-Fold LCP Images (`/products`, `/products/[id]`, Hero)**
   - Mark the first 2–4 visible product cards in `ProductGrid.tsx` with `priority` (and `fetchPriority="high"` on index `0`) instead of `loading="lazy"`.
   - Remove the duplicate `<link rel="preload" as="image">` on the second `60×60` thumbnail in `Gallery.tsx`.
   - Add `1440` to `images.deviceSizes` in `next.config.ts` so `1280px`–`1440px` laptops don't jump from `1200w` straight to `1920w`.
2. **Eliminate Unnecessary Post-Load API Calls on Product Pages**
   - Fetch published reviews server-side in `src/app/[locale]/products/[id]/page.tsx` and pass `initialReviews` + `initialAverageRating` into `ProductReviews.tsx` (eliminating `GET /api/reviews` on initial load).
   - Skip `GET /api/favorites?productId=...` in `FavoriteButton.tsx` for anonymous visitors (`!user`).
3. **Skip Supabase Client Hydration for Anonymous Visitors**
   - In `AuthLoader.tsx`, check `document.cookie` for a Supabase auth cookie (`sb-`) before calling `fetchSupabaseUser()` or importing `@supabase/supabase-js` on public pages.

---

## Phase 2: Edge CDN Caching & PostgreSQL Indexes

4. **Edge `Cache-Control` Headers on Public APIs & Static Assets**
   - Public read APIs (`GET /api/products`, `GET /api/potters`, `GET /api/reviews`): `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.
   - User-specific APIs (`GET /api/user/profile`, `GET /api/cart`): `Cache-Control: private, no-store`.
   - Static assets (`/icons/:path*`, `/home/:path*`, `/images/:path*`, `/pottery/:path*`) in `next.config.ts`: `Cache-Control: public, max-age=31536000, immutable`.
5. **Composite PostgreSQL Indexes (`prisma/schema.prisma`)**
   - `Product`: `@@index([isDraft, createdAt(sort: Desc)])`, `@@index([isDraft, category, createdAt(sort: Desc)])`, `@@index([isDraft, price])`.
   - `Potter`: `@@index([active, isDraft, createdAt(sort: Desc)])`.
   - `Favorite`: `@@unique([userId, productId])`.
   - `Review`: `@@index([productId, isDraft, createdAt(sort: Desc)])`.

---

## Phase 3: JS Bundle Trimming & Live Config Fixes

6. **Prune Dead Redux Slices from `src/store/store.ts`**
   - Remove legacy unused slices (`ordersList`, `orderDetails`, `payoutsList`, `payoutDetails`, `sellerPayoutList`, `sellerPayoutDetails`, `productsList`, `productDetails`, `pottersList`, `potterDetails`, `settings`, `notification`) from the global root store.
7. **Fix Live Canonical URL & Unused GTM Preload**
   - Update `NEXT_PUBLIC_BASE_URL` on Vercel Production to `https://www.mashiko-pottery.com` and set per-route `alternates.canonical` on `/products`, `/products/[id]`, `/potters`, `/potters/[id]`.
   - Audit and remove unused `googletagmanager.com/gtag/js` preload when GA4 is not actively running.
