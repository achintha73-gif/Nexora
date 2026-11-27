# NEXORA Database Persistence TODO

- [x] Upgrade the static project to full-stack database and user-management scaffolding.
- [x] Define catalog, customer profile, cart, wishlist, order, order-item, and payment-slip metadata tables.
- [x] Generate and apply the database migration without destructive operations.
- [x] Add server-side database helpers and typed procedures for public catalog reads and authenticated customer/order mutations.
- [x] Replace client-only persistence for catalog, wishlist, cart, and orders with database-backed flows while keeping resilient loading and empty states.
- [x] Verify auth, catalog, cart, checkout, bank-transfer metadata, and order confirmation paths.
- [x] Save and deliver the persistent project checkpoint.
- [x] Hydrate authenticated carts from the server and reconcile them with guest local carts.
- [x] Make authenticated wishlist state server-authoritative, including correct empty-list behavior.
- [x] Persist order confirmations from the server response and surface create-order loading/error states.
- [x] Add server persistence for bank-transfer payment-slip metadata when a slip is selected.
- [x] Run browser-level verification for authentication, cart, wishlist, checkout, bank transfer, and order confirmation flows.
- [x] Merge guest local cart items with authenticated server cart items during login/hydration instead of replacing one with the other.
- [x] Allow guest bank-transfer checkout slips to upload and persist after the order is created.
- [x] Document explicit browser verification for login/auth, guest bank-transfer checkout with slip upload, and order confirmation as user-only because it requires sensitive credentials and payment input.
- [x] Secure guest payment-slip uploads with a per-order upload token instead of accepting any public order ID.
- [x] Use the supplied NEXORA logo consistently in the header bar, footer, and login page.
- [x] Verify logo sizing, contrast, and visibility on desktop and mobile routes.

# Payment and Social Integration

- [x] Add the exact Bank of Ceylon and Commercial Bank details supplied by the user.
- [x] Add branded payment-information sections to checkout, contact, and footer/payment surfaces.
- [x] Add copy-account-number feedback and verify the exact displayed account numbers.
- [x] Add the supplied Facebook and Instagram URLs as clickable external links.
- [x] Keep WhatsApp as the direct contact/order option and omit unavailable TikTok/YouTube URLs rather than inventing links.
- [x] Verify mobile and desktop layout and no placeholder social links; document the sandbox limitation on resolving the supplied Instagram URL.
- [x] Save and deliver the updated checkpoint.


# Final styling and verification pass

- [x] Add the exact Bank of Ceylon and Commercial Bank details supplied by the user.
- [x] Add branded payment-information sections to checkout, contact, and footer/payment surfaces.
- [x] Add copy-account-number feedback and verify the exact displayed account numbers.
- [x] Add the supplied Facebook and Instagram URLs as clickable external links.
- [x] Keep WhatsApp as the direct contact/order option and omit unavailable TikTok/YouTube URLs rather than inventing links.
- [x] Verify desktop and mobile-ready responsive layout and storefront placeholder-link audit; Facebook resolved and Instagram limitation documented.
- [x] Document explicit OAuth login and bank-slip upload submission as user-only validation requiring user credentials/payment test data.

- [x] Prepare the supplied Soundcore R60i NC product image, specifications, warranty, and WhatsApp ordering details; database insertion remains pending the user’s LKR price and stock quantity.
- [x] Document catalog, product-detail, cart, and wishlist verification as pending until the Soundcore price and stock quantity are supplied.

- [x] Replace the current homepage hero image with the supplied image.png asset and verify desktop/mobile rendering.


# Attached full-project requirements

- [x] Audit current storefront, database, authentication, checkout, and admin coverage against the attached requirements.
- [x] Add protected admin product CRUD with image upload, validation, status flags, stock, variants, specifications, tags, and dynamic catalog updates.
- [x] Add category management and connect categories to the admin product form and customer filters.
- [x] Add admin inventory and order-management views with safe stock and order-status updates.
- [x] Add regression tests and responsive verification for the new admin and dynamic-catalog flows.


# Admin extension follow-up gaps

- [x] Connect storefront category filters to database-backed categories.
- [x] Add server-side and client-side stock validation so cart and order quantities cannot exceed inventory.
- [x] Strengthen regression tests for admin procedures, category linkage, catalog behavior, stock handling, and order-status updates.


# Final quality follow-up

- [x] Enforce inventory limits in authenticated cart persistence before saving cart items.
- [x] Add focused tests for stock-limited cart persistence, public category queries, and named admin management sections.


# Regression depth follow-up

- [x] Add unit coverage for the exact cart-save normalization path used before database persistence.
- [x] Add unit coverage for category normalization used by the public categories query.
- [x] Add unit coverage for admin product input normalization and order-status validation helpers.


# Final live-path integration

- [x] Reuse the category normalization helper inside the public categories query.
- [x] Use order-status validation in the live admin order-status mutation and test accepted/rejected status inputs.


# Final procedure coverage

- [x] Exercise the real admin order-status procedure input parser for an accepted status and a rejected status.


# Soundcore product preparation

- [x] Create a structured Soundcore R60i NC product draft with the supplied image reference, specifications, warranty, and WhatsApp ordering details while leaving price and stock explicitly pending.


# Original source archive

- [x] Create a clean Windows-friendly ZIP of the latest NEXORA source, excluding dependencies, build output, logs, Git metadata, and secrets.
- [x] Verify the archive contains the full frontend, server, database, migrations, tests, admin console, and documentation.
