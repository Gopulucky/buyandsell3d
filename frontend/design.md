# Design: buy&sell3d storefront

Shared by `/` and `/marketplace/home`. Both routes render the same homepage (short hero, then product cards, see below).
Uses the existing buy&sell3d colour and type values captured from the project
and recorded below. `src/lib/brand.ts` holds the shared identity and copy.

## System

- Genre: modern-minimal.
- Shape: Catalogue under a short text hero. Minimal: white space, thin rules, no
  decoration, no scroll storytelling.
- Theme: existing buy&sell3d brand; restrained colour, motion with a job.
- Cards and buttons are flat (owner's choice, 2026-11-29). The printed-layer edge, a
  stack of thin lines under a face, is no longer used: in a four-column grid it read as
  stacks or bundles. Keep it for bundle or collection cards, if those arrive.
- Beside the hero text: the owner's brand photograph.
- No catalogue data: the hero stays; the rows show an honest loading, empty or error state.
- Keep actual content, links and API wiring. Never invent products or social proof.

## Tokens

`src/app/globals.css` defines the light brand scales and semantic aliases.
`src/styles/marketplace/tokens.css` defines the dark scales and storefront scale.

"Ink & Vermilion" palette (owner's choice, 2026-12-05; it replaced "Tactile Studio"), used
60/30/10. Token names are unchanged (`slate-*`, `violet-*`, `ember-*`; `violet` now holds
the ink scale), only their values; `scripts/machines/brand-palette.test.mjs` pins the
anchors, the WCAG AA pairs and the hue gaps.

- 60% neutrals (`slate-*`): page Paper `#FAFAF9`; cards, header, search and dialogs white;
  render stages and idle chips Soft Slate `#EFEFF2`; text `#16151A`, muted `#5B5A63`.
  Dark: page `#0F0F13`, cards `#17171C`, text `#ECECF0`.
- 30% Ink (`violet-*`, `primary`): `#17171C` with white text; `#EFEFF2` as its tint. In dark mode
  the primary flips to near-white `#F2F2F5` with dark ink (`--on-solid-primary`).
- 10% Signal Vermilion (`ember-*`): `#CC4A1A` with white text (4.6:1); dark `#FF8654` with dark
  ink. An accent only: cart count, notification dot, the wordmark `&` and `3d`, review stars,
  Featured tags. Buttons that take money (`variant="buy"`: Buy now, Checkout, Pay, Continue
  payment) are the primary ink (owner's choice, 2026-11-29). Soft tint `#FDEDE6` with `#A9420F`
  text for Featured tags.
- Format colours (`--format-*`): printed is solid ink with white text, digital is the light tint
  with ink text, on the card tags. Hero buttons follow importance, not format.
- Text and solid selected borders in the accent use `ember-ink` (`#A9420F`); translucent
  `ember/NN` tints are decorative.
- Vermilion sits close to the error red on the colour wheel, so the tests keep them at least
  15° of hue apart (accent 16°, error red 0°), and an error always carries an icon or a message,
  never colour alone.
- Warning amber is a yellow-ochre (`#C99A06`, ink `#7A5600`), held at least 15° of hue
  away from the vermilion so a warning never reads as the brand. Warning text uses `warning-ink`.
- Moss (`#059669`) is functional only: success states. Never identity: not in the
  logo, marketing or any portal.
- Portals (Creator Studio, Print Partner Console, Admin) wear the same palette as
  the storefront: ink is identity (active nav, tabs, page and KPI icons, links, primary
  buttons). Vermilion stays a fill for selected chips and badges. Green, ochre and red appear
  only as status. The Creator path badge is the one variation: Studio is a vermilion tint,
  Seller ink, Designer neutral. Pinned by `scripts/machines/brand-palette.test.mjs`.
- Input borders (`slate-8`) meet 3:1 non-text contrast on page and card.
- Day/night: `ThemeToggle` in every header (sun in day, moon at night, 44px target,
  `role="switch"` named "Night mode"). Below 23rem it moves into the phone menu. Starts from the OS scheme; a click is stored
  by next-themes. `dark:` utilities follow the `.dark` class, not the media query.
- Logo (`components/shared/wordmark.tsx`, paths in `src/lib/logo-paths.ts`): the owner's
  drawn wordmark, ink "buy" and "sell", vermilion "&" and "3d". Short mark "&3d" for the
  browser tab and home-screen icon. Traced from their specification sheets; if a
  designer supplies vector files, replace the paths. Never smaller than 20px high.
  The drawn shapes are unchanged by the 2026-12-05 palette; only the colours moved.
- Rubik: headings and product names (class `.display` for titles, sentence case). Nunito Sans:
  navigation, descriptions, prices, buttons. Weights 400, 500, 600, 700. Both are self-hosted;
  Nunito Sans digits are one width by default, so prices line up without a `tnum` feature.
- Type sizes (owner's brief, 2026-11-29):
  hero headline 700, line height 1.07, tracking -0.03em; hero sentence 18px, 1.6, at most
  46ch; hero buttons one 15px semibold label. Card: category 11px/500 uppercase, 0.08em;
  title 16px/600 (15px on phones), 1.3, always two lines tall so rows align; creator 13px.
  Product page: price 28px/700, -0.02em; description at most 60ch, 1.65;
  fact tables and cells 13px muted keys, 15px/600 values.
- Prices and measurements use tabular figures.
  Buttons and chips are pill shaped; text fields and pickers have 12px corners (`rounded-lg`).
- Currency and measurements: Nunito Sans (digits are one width by default).
- Font variables belong on `html` so root theme aliases resolve correctly.
- Fonts are self-hosted in `src/app/fonts` via `next/font/local` (latin + latin-ext, OFL
  licences alongside); never `next/font/google`, so builds need no network.
  Regenerate with `scripts/fonts/build_fonts.py`.
- One container for header, pages and footer (`.store-container`): at most 1600px of
  content, 32-48px outer margins on desktop, 16px on phones.
- Skip link (`components/shared/skip-link.tsx`): the first focusable element in every shell, visible only on
  focus, jumping to `<main id="main-content">`.
- Dialogs: the close button has a 44px hit area (16px icon); the title keeps clear of it.
- Grid gap: `--store-gap` (1.5rem). Space between page sections: `--store-stack` (2.5rem).
- Card and picture radius: `--store-radius` (0.75rem). Buttons are 44-48px high.
- Surface/text pairs use semantic tokens and switch together in dark mode.

## Header, search and preferences

- The shop header holds the logo, one search field, day/night, the cart and the account
  (or sign in). No category picker or "Orders" link there.
- Country/currency and notifications open from the account menu, which shows a dot when
  an alert is unread. Signed-out visitors have no account menu, so for them country
  stays in the footer.
- One search per screen: the header on wide screens; on phones the catalogue's own
  field, and the menu's field on other pages.
- Categories come from `src/lib/categories.ts`, in that order, everywhere.

## Product cards and catalogue

- Catalogue order: category chips, title and one line, product type tabs (All, Digital
  models, Printed products), count left and one Sort picker right, grid, pager. No side
  panel and no price or currency boxes; `min_price`, `max_price` and `currency` in a
  saved link still apply and show as removable chips.
- The lead line promises prints only when they can be ordered.
- Category chips (`components/marketplace/chip-row.tsx`) are the same on the home page
  and the catalogue; the chosen one is solid ink. The row scrolls sideways and stays
  stuck under the header (`.filter-bar`). Choosing a category on the catalogue shows
  the results from the top.
- Grid: 4 columns from 64rem, 3 from 40rem, 2 below (`.catalogue-grid`), also used for
  creator pages and Similar designs.
- Card: 4:3 picture, edge to edge, shown whole (`object-fit: contain`), wishlist heart,
  uppercase category, name, creator, one price ("From" when two formats), one "View
  product" button. A featured listing adds one tag; no rating or Add to cart.
- Card face: flat, 1rem corners, 1px border. Pointing at it lifts it 3px with a soft
  shadow and fills "View product" solid ink.
- The whole card opens the product (the title link is stretched over it). The heart
  and the creator's name keep their own targets.
- Heart (`WishlistButton`, `useWishlist`): outline until saved, then filled red, on
  cards and the product page. Pressing it again removes the item.
- Picture tag: "Digital" / "Printed" only when that grid has printable listings and is
  not filtered to one format (`showsFormatTags`). Otherwise a download shows its file
  type (STL, 3MF), and nothing when the listing gives none.
- Prices drop empty paise (`₹249`, `₹249.50`).
- The pager shows only when there is more than one page.

## Product page

- Gallery frame is 4:3 like the renders (square on phones), with no white behind pictures.
  A picture leads; the 3D viewer loads only on "View in 3D" (or the 3D thumbnail), or at
  once when a listing has no picture.
- Same container as the catalogue. Viewer and then the facts take the width; a narrow
  purchase column (360px) sits 48px to the right and scrolls with the page, never pinned
  (owner's choice, 2026-11-29: a pinned column felt pushy). At 64rem and below it is one
  column (name, viewer, price and buttons, facts), and a bottom bar with price and "Add to
  cart" appears while the real buttons are off screen.
- Buy column order: name, creator, price (28px), a picker only when there are two formats,
  two quiet lines ("Instant STL download (25 KB)", then "Personal Use licence · Printability
  passed"), "Add to cart" (solid ink) with the heart beside it, "Buy now" (outlined),
  payment methods, then one small paragraph: delivery and the refund promise.
- "What was checked?" is an "i" button beside "Printability passed" and "What's allowed?" one
  beside the licence (`InfoPopover`): the note floats beside it, one at a time, and the
  purchase column never moves.
- The 3D viewer asks no other website for anything (lights are in the scene). It shows a
  spinner from the click, gives up after 15 seconds, and then offers "Try again" and
  "View the picture instead" (`preview-fallback.tsx`).
- The review prompt for non-buyers is a muted sentence with a plain link.
- Say only what is true. The summary line and cells come from the listing
  (`src/lib/product-details.ts`); a missing fact is left out. The printability note describes what
  `backend/app/services/printability.py` really checks. The licence summary appears only
  for licences the Terms describe. Payment methods show only when the API reports that
  checkout works. The refund line repeats the refund policy.
- Facts, once each: About this design, What's included (full list, with the exact file
  you download), Printing specifications (cells), Creator (designs, month joined,
  Report this listing), Reviews. Section name at the side from 90rem, above below that,
  separated by thin rules.
- Last, full width: one row of four (`src/lib/product-discovery.ts`): similar designs,
  else more from the creator, else the same category.
- Reviews name the buyer by first name or "Verified buyer", never an email.

## Home layout

Order, top to bottom: header with search, category chips, a short hero, a "New
arrivals" row of product cards, a "Trending" row, a trust strip. The hero holds the
headline "Ideas you can hold.", one sentence that promises delivery only when printed
orders work (`heroSentence` in `src/lib/store-availability.ts`) and two buttons, with the brand photograph (parcel and desk
organiser, `public/hero/`) beside it on wide screens and below it on phones. It is an
AI-made scene the owner supplied, shown whole; replace it with a real photograph of
a real order when there is one. Targets, checked by `scripts/marketplace-smoke.mjs`:
a product card begins on the first screen at 320-1920 px and fewer than 80 words come
before it.

- Hero buttons: the first is solid ink, the second outlined. While printing is closed:
  "Browse digital models" (download icon), then "Printed products" with a "Soon" pill.
  Once open: "Shop printed products", then "Browse digital models". One line each,
  48px high, side by side where they fit and stacked below 35rem. "Tell us what you'd
  like us to make" sits 16px below in muted text, underlined at rest (a faint line) and in ink on hover and focus, so it reads as a control and not a caption.
- Home uses the same product card as the catalogue; the catalogue adds only the type
  tabs and sorting.
- First row: four, three, or two by two. Trending scrolls with its arrows and shows no
  scrollbar; it runs on into the page margin, so when it holds more cards than fit the next one shows at the edge.
- The two "Browse all products" links carry a hidden suffix ("from New arrivals", "from Trending").
- The survey popup never opens on a timer alone: after one product page plus 30 seconds, or a second
  product page; the hero button still opens it on request.
- No creator or print-partner promotion on the home page (see
  `docs/superpowers/specs/2026-11-11-customer-clarity-design.md`).

## Cart and orders

- Cart: the header's width (`store-container`). Item rows beside a 320px "Price details"
  card: image, title, format and price on the left, quantity and Remove on the right of
  the same row (under the details on phones). The summary says "Subtotal (n items)". On
  phones the total and Checkout sit in a fixed bottom bar.
- A digital file is one licence: "1 licence" instead of a stepper. The server never adds
  up or charges a second copy (`payments.is_digital_line`, `lineQuantity`).
  Totals and blocked states come from `src/lib/cart-summary.ts`.
- Quantity changes show at once and sync in the background; the navbar badge and the
  cart page share one `["cart"]` query (`src/lib/use-cart.ts`).
- Orders: filter chips (All, In progress, Delivered, Cancelled) and one card per order
  with a plain-language headline from `src/lib/order-view.ts`. Digital-only paid orders
  read "Ready to download" with no print progress bar.
- Checked by `node scripts/cart-orders-smoke.mjs` and the query-count tests in
  `backend/tests/test_cart_orders_queries.py`.

## Images

- Every uploaded product image also gets a 480px WebP copy (`thumb_url`, made in
  `backend/app/core/images.py`). Cards, the cart, orders, wishlist and creator lists
  show it through `productThumb` / `ThumbImage`, falling back to the original when the
  copy is missing (images uploaded before thumbnails) or fails to load.
- The product page keeps the full-size image. Existing images are filled in with
  `python -m scripts.backfill_thumbnails` (counts only unless `--apply`).

## Controls

- Browse action: `--store-action` / `--store-action-ink`, 48px high.
- Secondary links: underlined, 44px minimum hit height, no appended arrow text.
- Cart buttons: independent of product links, with loading and inline outcome states.
- Instant focus outlines use `--store-focus`; reduced motion removes animations.
- Text fields and pickers show focus on their own edge (the header search lights its
  whole pill), never as a second ring behind them. Buttons and links keep the outline
  for keyboard users.
- Use sentence case for labels, with normal letter spacing.

## Motion and imagery

Styles are in `src/styles/marketplace/motion.css` (cards, hero) and `pages.css`.

- Nothing animates on scroll or load. The only motion answers a person: a card lifts
  on hover and focus, a hero button gains a soft shadow, buttons press, menus open.
- The header is solid white (carbon at night); nothing shows through it.
- Animate `transform` and `box-shadow` only here; rail scrolling respects reduced motion.
- Category links are chips; hovering one outlines it in ink.
- Uploaded product media is the source for hero and card images.
- Failed images show a labelled fallback.
- The existing gradient wordmark remains a brand asset, not heading decoration.

## Exports

Storefront CSS: `src/styles/marketplace/{tokens,base,storefront}.css`.
Browser verification: `node scripts/marketplace-smoke.mjs` with a local server.
Test fixtures are intercepted in the browser and never shipped in the catalogue.
