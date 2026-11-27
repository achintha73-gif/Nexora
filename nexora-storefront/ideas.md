# NEXORA Design Direction

## Three stylistic approaches

### Theme Name: Gallery Black
Very dark editorial commerce with metallic product photography, electric lime accents, and gallery-like negative space. It feels directional, premium, and slightly rebellious.
Probability: 0.03

### Theme Name: Coastal Utility
A sun-washed Sri Lankan coastal palette with cobalt, sand, and citrus; practical layouts and tactile product cards make the store feel open, warm, and dependable.
Probability: 0.07

### Theme Name: Signal / Supply
A high-contrast editorial retail system inspired by Japanese packaging, industrial catalogues, and airport wayfinding: ink, warm white, safety orange, and small labels create a precise but energetic store.
Probability: 0.02

## Chosen approach: Signal / Supply

### Design Movement
Contemporary editorial brutalism softened by premium product-catalogue discipline: high-contrast paper surfaces, oversized display typography, rigorous labels, and purposeful asymmetry.

### Core Principles
1. **Catalogued clarity:** every product, price, and action is legible at a glance.
2. **Warm precision:** the interface feels engineered but not cold, using warm whites, ink-black, and one ownable orange signal color.
3. **Asymmetrical rhythm:** hero sections, editorial promos, and product groupings avoid a generic centered template.
4. **Tactile utility:** borders, tags, fine rules, and subtle paper texture create a physical retail feeling.

### Color Philosophy
NEXORA lives on warm paper rather than clinical white, with carbon ink for confidence and a signal orange used like a physical indicator light: only where the customer should look, act, or notice. Cobalt is reserved for selected product/category accents and link states. The palette should feel like premium packaging on a workbench, not a generic tech gradient.

### Layout Paradigm
Use an editorial split-column shell: a compact utility rail and stacked content modules on desktop, collapsing into a strong top bar and 2-column product grid on mobile. Hero content should sit off-center, with image mass on one side and a floating product note or offer tag creating visual tension.

### Signature Elements
- A recurring orange “signal dot” and micro-label system for newness, availability, and promotions.
- Thin black rules and offset label blocks that feel like packaging annotations.
- Product cards with oversized image fields, square corners softened only at the outer shell, and a small utility row for SKU/category metadata.

### Interaction Philosophy
Interactions should feel like physical controls: clear press states, quick snap transitions, and immediate toast feedback. Favorites and cart actions should visibly acknowledge the action without theatrics; drawers and mobile menus should slide in with a decisive, short motion.

### Animation
Use 160–220ms ease-out transitions for buttons, links, image scale, and badges. Add subtle staggered reveal for editorial sections and product grids (40ms increments). Cart/wishlist confirmation uses a small translate-y and opacity transition. Honor prefers-reduced-motion by disabling non-essential movement.

### Typography System
Use **Space Grotesk** for display, labels, prices, and navigation: geometric, slightly technical, and distinctive. Pair it with **DM Sans** for descriptions, forms, and longer reading. Headlines use tight tracking and occasional italic emphasis; micro-labels are uppercase with 0.14em letter spacing. Prices use large, tabular-feeling numerals.

### Brand Essence
NEXORA is a curated phone-accessories shop for Sri Lankan customers who want everyday tech to look considered, last longer, and arrive without friction. Personality: **precise, upbeat, assured**.

### Brand Voice
Headlines are short, useful, and slightly editorial. CTAs are direct and active. Microcopy is warm but never fluffy.

Example headline: “Better gear for the way you move.”
Example CTA: “Build your everyday kit.”

### Wordmark & Logo
Use the official logo asset wherever available. If the supplied logo is unavailable in the workspace, use a temporary bold graphic monogram mark based on a split “N” made from two offset signal bars, never plain text as a logo; keep the mark compact and high-contrast.

### Signature Brand Color
**Signal Orange — #F05A28**, used sparingly for primary actions, sale callouts, and the NEXORA mark accent.

## Implementation reminder
Every CSS/component/page file should keep this direction in mind: warm paper, carbon ink, signal orange, editorial asymmetry, catalogued clarity, tactile utility. When in doubt, ask: “Does this choice reinforce or dilute Signal / Supply?”
