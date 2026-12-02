# Mashiko Pottery — Holistic UI Improvement Plan

_Based on live Desktop (`1280×800`) and Mobile (`390×844`) audits of `https://www.mashiko-pottery.com` and codebase review on 2026-12-02._

---

## Phased Execution Roadmap

### UI Phase 1 — Design Tokens & Global Chrome

- Shared `buttonStyles()` helper in `src/components/ui/Button.tsx` (eliminating nested `<a><button>` HTML).
- Shared `Breadcrumb` primitive (`src/components/ui/Breadcrumb.tsx`) using `Home / ...` and warm `stone-*` / terracotta tokens.
- `Navbar.tsx`: calm desktop auth hierarchy (no heavy `Logout` button competing with nav), persistent mobile Cart icon + badge (`44px` tap target), `44px` mobile drawer links, aligned `LanguageSelector`, and `stone-*` focus/hover tokens.
- `DemoBanner.tsx`: compact single-line mobile layout + dismissible (`sessionStorage`) close action to reclaim mobile above-the-fold space.
- `Footer.tsx`: comfortable mobile link tap padding and footer `LanguageSelector`.

### UI Phase 2 — Shopping Funnel (`/products`, `/products/[id]`, `/cart`)

- `/products`: collapsible mobile filter drawer, single-row horizontal category pills, `12`-per-page (`12/24/36/48`) 4-col desktop / 2-col mobile grid, `"In stock only"` filter, unified `h-10`/`rounded-md` toolbar controls, fixed-height `ProductCard` with potter/studio attribution.
- `/products/[id]`: align `ProductReviews` inside `max-w-6xl px-4 sm:px-6 lg:px-8`, unify CTA heights (`h-12`), clear `"In your cart (1 of 1) → View Cart"` state, uniform `rounded-lg` radii, and 4-col `More from this potter` grid.
- `/cart`: valid `<IntentLink>` CTA, warm editorial empty state, cart hydration skeleton, larger `Remove` tap target, and `Home / Cart` breadcrumb.

### UI Phase 3 — Discovery & Storytelling (`/`, `/potters`, `/potters/[id]`)

- `/`: horizontal snap-scroll `CategoryStrip` / `FeaturedCollections` / `PotterSpotlights` on `< sm` to reduce mobile scroll depth, consistent section header & CTA rhythm.
- `/potters`: collapsible mobile filters, unified toolbar controls & pagination touch targets.
- `/potters/[id]`: `Home` breadcrumb root, bottom `PaginationBar`, `12`-per-page 4-col desktop / 2-col mobile grid, fixed-height `ProductCard`, and `"In stock"` filter/sort.

### UI Phase 4 — Editorial, Auth & Dashboards (`/about`, `/contact`, `/faq`, `/shipping`, `/privacy`, `/terms`, `/login`, `/register/*`, `/orders`, `/profile`, `/seller/*`, `/admin/*`)

- Migrate all editorial & legal pages from `gray-*` / `bg-white` / `font-bold` to `#faf7f2` / `stone-*` / `font-serif font-semibold` with terracotta eyebrows and `Breadcrumb`.
- `/login`: add `– Mashiko Pottery` title suffix, signed-in notice/redirect, unified inputs, and registration link.
- `/orders` & `/profile`: valid link buttons, loading skeletons, `Breadcrumb`, and `font-serif` consistency.
- `/seller/*` & `/admin/*`: remove duplicate nested `<main>` landmark, unify shell framing, horizontally scrollable mobile sub-nav tabs, and consistent table/form spacing.
