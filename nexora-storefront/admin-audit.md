# NEXORA Admin Extension Audit

The current project already has a React storefront, tRPC API, Drizzle/MySQL persistence, Manus OAuth users with an admin role, persistent products, carts, wishlists, orders, and secure guest payment-slip uploads. The public catalog is fetched from `catalog.list`, so customer-facing pages are already database-backed rather than dependent on the static catalog fallback.

The remaining gap is administrative control. There is currently no admin route, no protected product CRUD procedure, no category table or category CRUD, no product image upload workflow, and no order-management UI. The existing product table supports name, category, description, price, compare-at price, badge, stock, one image, colors JSON, specifications JSON, and active status. It does not yet support brand, SKU, variants, tags, featured/best-seller/new-arrival flags, or multiple product images.

Implementation direction: preserve the existing React + tRPC + Drizzle/MySQL architecture instead of converting the working project to a separate vanilla HTML + MongoDB stack. Extend the existing schema and API with an admin-only product/category management surface, use the existing S3 storage helper for image bytes, and keep the public catalog as the single customer-facing source of truth.
