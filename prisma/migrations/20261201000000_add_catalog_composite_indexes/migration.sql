-- Add composite indexes for catalog listing, potter filtering, reviews, and favorites lookups
CREATE INDEX IF NOT EXISTS "Potter_active_isDraft_createdAt_idx" ON "Potter"("active", "isDraft", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "Product_isDraft_createdAt_idx" ON "Product"("isDraft", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "Product_isDraft_category_createdAt_idx" ON "Product"("isDraft", "category", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "Product_isDraft_price_idx" ON "Product"("isDraft", "price");

CREATE INDEX IF NOT EXISTS "Review_productId_isDraft_createdAt_idx" ON "Review"("productId", "isDraft", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "Favorite_userId_productId_idx" ON "Favorite"("userId", "productId");
