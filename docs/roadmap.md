# Mashiko Pottery — Next Steps & Prioritized Roadmap

_Originally audited on 2026-12-01. **Updated 2026-12-24:** Almost all Priority 1–4 items below have been shipped on `main` (PRs #35–#63), including GitHub Actions CI, customer order history, inquiries/newsletter APIs, Admin/Seller portals, Stripe Elements + webhooks, wishlists/reviews/promo codes, Glaze Guide, Fair Map, 7-day/on-demand ISR + bot protection, Cloudflare R2 media migration, and Legal/IP prototype copy hardening. Retained below as a historical reference._

---

## Priority 1 (Do First): Fix Live Bugs & High-Leverage Quick Wins

Real issues currently visible on `mashiko-pottery.com` or low-effort fixes that immediately improve quality and reliability:

1. **Fix broken tag links on Product Detail pages & clean `mock` tags**
   - In `src/components/products/ProductDetails.tsx`, clicking a product tag navigates to `/${locale}/products?search=...`, but `/products` reads `?q=`. Clicking any tag currently leaves all products unfiltered.
   - Live products (e.g. `/en/products/723`) expose an internal `mock` tag publicly alongside real ceramic tags (`mishima`, `zogan`, etc.). Filter internal tags or remove them from the database.
2. **Fix locale/ISR cache inconsistency (`zh` vs `en`/`ja`)**
   - On live, `/zh/potters` showed `13` studios (`713` products) while `/en/potters` and `/ja/potters` showed `16` studios (`717` products), and initial loads briefly showed stale counts before updating.
   - Add on-demand `revalidateTag` / `revalidatePath` in admin & seller write endpoints so all 3 locales stay in sync immediately after edits.
3. **Wire up the custom 404 page for unknown routes**
   - `src/app/[locale]/not-found.tsx` only renders when `notFound()` is called explicitly. Unmatched paths (e.g. `/en/explore`) currently fall back to the bare Next.js 404 with no navbar or footer.
   - Add a `src/app/[locale]/[...rest]/page.tsx` catch-all that calls `notFound()`.
4. **Add GitHub Actions CI**
   - There is currently no `.github/workflows/` pipeline. Add a CI workflow that runs `npm run lint`, `npm run format:check`, `npm test`, and `npm run build` on every PR before Vercel deploys.
5. **Quick live UI & accessibility polish**
   - Link cart item thumbnails/titles in `src/app/[locale]/cart/CartClient.tsx` back to `/${locale}/products/${item.id}`.
   - Standardize currency formatting (`¥` in cart vs `￥` via `formatYen` in catalog) and page title dashes (`—` vs `–`).
   - Add `aria-expanded` to the PDP `Care & Handling` accordion, add ellipsis (`1 2 … 72`) to catalog pagination, and check why `/icons/step1.svg`–`step4.svg` on the homepage render with a null/zero bounding box.

---

## Priority 2: Complete the Core E-Commerce & Marketplace Loop

The database (`prisma/schema.prisma`) already models a full marketplace, and several flows are halfway wired:

1. **Customer Order History & Tracking (`/[locale]/orders` or inside `/profile`)**
   - `GET /api/orders` (`src/app/api/orders/route.ts`) already exists and returns a user's orders, but once a buyer leaves the checkout confirmation screen there is no UI to view past orders, statuses, or `trackingNumber`.
2. **Connect Contact & Newsletter forms to the backend**
   - `src/app/[locale]/contact/ContactClient.tsx` validates and shows a success state client-side, then discards the message—even though the `Inquiry` model already exists in Prisma. Wire it to `POST /api/inquiries` + email notification.
   - `src/components/home/NewsletterForm.tsx` is also a client-only no-op. Persist signups (or connect to Resend / Mailchimp) to capture kiln-drop leads.
3. **Promote the `__kiv` Admin & Seller operations**
   - Order and payout management are scaffolded under `src/app/__kiv/` (`admin/orders`, `admin/payouts`, `seller/payouts`). Moving these into active routes (with order status updates and tracking number entry) closes the operational loop for admins and potters.
4. **Live Payments + Webhooks + Transactional Emails (if moving beyond demo mode)**
   - `src/lib/payments/gateways/stripeLiveGateway.ts` creates Stripe PaymentIntents, but production checkout needs **Stripe Elements** (for PCI compliance), a verified `POST /api/webhooks/stripe` handler to confirm payment & decrement stock atomically, and automated order/shipping emails (e.g., Resend).

---

## Priority 3: Growth, SEO & Shopping Conversion

1. **Dynamic Sitemap + Structured Data (JSON-LD) + Canonical/`hreflang`**
   - `src/app/sitemap.ts` currently only indexes the 9 static routes—none of the 700+ `/products/[id]` or 16 `/potters/[id]` pages are in `sitemap.xml`.
   - There is currently no `application/ld+json` markup anywhere in `src/`. Adding `Product` (price, stock, image, potter/brand) and `BreadcrumbList` JSON-LD plus `metadataBase` / canonical alternates in `src/app/[locale]/layout.tsx` will improve search visibility and rich snippets.
2. **Catalog Discovery Upgrades (`/products`)**
   - Add **sorting** (Newest, Price: Low to High, Price: High to Low) and a **Potter/Studio filter**.
   - Remove the duplicate category selector (currently shown as both pill buttons and a dropdown).
3. **Wishlist / Favorites & Verified Reviews**
   - Both `Favorite` and `Review` tables already exist in `prisma/schema.prisma`. For one-of-a-kind ceramics (`stock = 1`), saving pieces and leaving potter/product reviews are major trust and retention drivers.
4. **International Shipping & Promo Codes**
   - The hero promises _"Shipped worldwide,"_ and `ShippingRate` + `PromoCode` tables exist in Prisma, while `src/lib/payments/config.ts` currently uses flat domestic JPY rates (`¥1,200` / `¥1,800`). Wiring DB-backed weight/region shipping and promo codes makes checkout match that promise.
5. **Visual storytelling on `/about`**
   - `/about` is currently text-only; adding Mashiko kiln/clay photography will match the visual quality of the homepage and studio pages.

---

## Priority 4: Engineering Hygiene & Maintenance

1. **Prune unused dependencies from `package.json`**
   - `express`, `express-rate-limit`, `express-session`, `helmet`, `morgan`, `cors`, `bcrypt`, `jsonwebtoken`, `nodemailer`, `pdf-lib`, `cypress`, and `supertest` have zero imports in `src/`. Removing them reduces install size and security audit noise.
2. **Add E2E tests (Playwright)** covering the core revenue funnel (browse → add to cart → login/cart merge → checkout) and role guards (`/admin`, `/seller`).
3. **Add runtime error monitoring (e.g. Sentry)** alongside GA4 and Vercel Speed Insights, and clean up stale merged git branches (~30 local/remote branches).

---

## Suggested Starting Order

- **Production-ready store path:** Priority 1 → Priority 2 (Order History + Inquiry/Newsletter + Stripe Webhooks) → Priority 3 (Dynamic Sitemap + JSON-LD).
- **Showcase/portfolio polish path:** Priority 1 → Priority 3 (Sitemap/JSON-LD + Catalog Sort/Potter Filter + Wishlist).
