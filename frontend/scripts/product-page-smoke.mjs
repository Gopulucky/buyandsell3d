/**
 * Product page checks against isolated API fixtures: layout order, the clickable
 * gallery, price-before-format, and how the 3D viewer answers a mouse.
 * Does not verify a real backend, real uploads or a real model file.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.argv[2] || 'http://127.0.0.1:3000';
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'msedge',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const swatch = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${fill}"/></svg>`;
const media = [
  { id: 1, media_url: 'http://fixture.test/side.svg', media_type: 'image', is_primary: false },
  { id: 2, media_url: 'http://fixture.test/front.svg', media_type: 'image', is_primary: true },
];
const stl = `solid cube
facet normal 0 0 1
outer loop
vertex 0 0 10
vertex 10 0 10
vertex 10 10 10
endloop
endfacet
facet normal 0 0 1
outer loop
vertex 0 0 10
vertex 10 10 10
vertex 0 10 10
endloop
endfacet
facet normal 0 0 -1
outer loop
vertex 0 0 0
vertex 10 10 0
vertex 10 0 0
endloop
endfacet
facet normal 0 0 -1
outer loop
vertex 0 0 0
vertex 0 10 0
vertex 10 10 0
endloop
endfacet
endsolid cube`;
const description = 'A square dice tower with three internal baffles, an open top and a front exit window onto a tray with a rim. Size 80 x 120 x 160 mm. Suggested material PLA or PETG at 0.2 mm layer height. Prints with no supports. Lay the baffles flat for the cleanest finish and sand the tray rim lightly.';
const product = {
  id: 9100, title: 'QA dice tower', description, category: 'Tabletop', creator_id: 7, creator_name: 'gopuhardik',
  print_settings: { recommended_materials: ['PLA', 'PETG'], layer_height: '0.2mm', supports: 'none' },
  price: 199, currency: 'INR', is_mode_2_active: true, digital_download_enabled: true, license_type: 'Personal Use',
  versions: [{ preview_url: 'http://fixture.test/m.stl', is_latest: true, file_format: 'STL', file_size: 2048,
    printability_report: { status: 'pass', volume_mm3: 357300, dimensions: { x: 80, y: 120, z: 160 } } }],
  media,
};

const other = { ...product, id: 9101, title: 'QA tile set', versions: [{ is_latest: true, file_format: 'STL' }], media: [] };

async function open(reducedMotion, { signedIn = false, checkout = false, saved = [], viewport = { width: 1280, height: 800 }, model = { answer: true } } = {}) {
  const wishlist = new Set(saved);
  const writes = [];
  const context = await browser.newContext({ reducedMotion, bypassCSP: true, viewport });
  if (signedIn) await context.addInitScript(() => {
    localStorage.setItem('token', 'qa-only-token');
    localStorage.setItem('user', JSON.stringify({ id: 99, email: 'qa@example.test', role: 'customer' }));
  });
  await context.route('http://fixture.test/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('.stl') && !model.answer) return new Promise(() => {});
    if (path.endsWith('.stl')) return route.fulfill({ body: stl, contentType: 'model/stl', headers: { 'access-control-allow-origin': '*' } });
    return route.fulfill({ body: swatch(path.includes('front') ? '#0E5E6F' : '#FF7A1A'), contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' } });
  });
  await context.route('**/api/**', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const send = (json) => route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (url.pathname.includes('/api/wishlist')) {
      const id = Number(url.pathname.split('/').pop());
      if (request.method() === 'GET') return send([...wishlist].map((product_id) => ({ product_id })));
      writes.push([request.method(), id]);
      if (request.method() === 'POST') wishlist.add(id); else wishlist.delete(id);
      return send({ product_id: id });
    }
    if (url.pathname.endsWith('/users/me')) return send({ id: 99, email: 'qa@example.test', role: 'customer' });
    if (url.pathname.endsWith('/marketplace/homepage')) return send({ availability: { checkout, printed: false } });
    if (url.pathname.endsWith('/api/creators/7/products')) return send([product, other]);
    if (url.pathname.endsWith('/marketplace/products/9100')) return send(product);
    if (url.pathname.endsWith('/api/creators/7')) return send({ id: 7, name: 'gopuhardik', product_count: 13, follower_count: 0, member_since: '2026-07-27T17:20:05' });
    return send([]);
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${base}/marketplace/9100`);
  await page.getByRole('heading', { level: 1, name: 'QA dice tower' }).waitFor();
  return { context, page, errors, writes };
}

try {
  // --- Layout, gallery, price, format -------------------------------------------------
  const { context, page, errors } = await open('no-preference');

  await page.getByRole('heading', { name: 'More from gopuhardik' }).waitFor();
  const sections = await page.locator('main section > h2').allInnerTexts();
  assert.deepEqual(sections.map((t) => t.replaceAll('’', "'")), ['About this design', "What's included", 'Printing specifications', 'Creator', 'Reviews', 'More from gopuhardik']);
  const columns = await page.evaluate(() => {
    const box = (selector) => document.querySelector(selector).getBoundingClientRect();
    const [gallery, title, details, layout] = [box('[data-flow="product-gallery"]'), box('h1'), box('.product-details'), box('.product-layout')];
    return { beside: title.left >= gallery.right, share: gallery.width / layout.width, under: Math.abs(details.width - gallery.width) <= 1 && title.left >= details.right };
  });
  assert.ok(columns.beside, 'the title sits in the purchase column, beside the viewer');
  assert.ok(columns.share > 0.64, `the viewer takes most of the width (${columns.share})`);
  const side = await page.evaluate(() => {
    const [buy, media] = ['.product-buy', '.product-media'].map((s) => document.querySelector(s).getBoundingClientRect());
    return { width: Math.round(buy.width), gap: Math.round(buy.left - media.right), position: getComputedStyle(document.querySelector('.product-buy')).position };
  });
  assert.ok(side.width <= 360, `purchase column is ${side.width}px`);
  assert.ok(side.gap >= 40 && side.gap <= 48, `gap is ${side.gap}px`);
  assert.equal(side.position, 'static', 'the purchase column scrolls with the page');
  assert.ok(columns.under, 'the facts sit under the viewer, leaving the purchase column its own side');

  // Add to cart leads in vermilion; Buy now is a quiet ink outline under it.
  const fill = (name) => page.getByRole('button', { name }).first().evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.getByRole('button', { name: /^Follow/ }).waitFor();
  assert.equal(await fill('Add to cart'), 'rgb(210, 43, 29)');
  assert.equal(await fill('Buy now'), 'rgba(0, 0, 0, 0)');
  assert.deepEqual(await page.getByRole('button', { name: 'Buy now' }).evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).borderTopWidth]), ['rgb(23, 23, 23)', '1px']);
  assert.equal(await fill(/^Follow/), 'rgb(23, 23, 23)');
  // The buy buttons are on the first screen, and a lone format is a line, not a radio button.
  assert.ok((await page.getByRole('button', { name: 'Buy now' }).boundingBox()).y + 44 <= 800, 'buy buttons above the fold');
  assert.equal(await page.getByRole('radio', { name: /Digital model file/ }).count(), 0);
  // One quiet line instead of a banner and a row of pills.
  assert.equal((await page.locator('[data-flow="buy-summary"]').innerText()).replace(/\s+/g, ' ').trim(), 'Instant STL download (2 KB) Personal Use licence · Printability passed');
  assert.equal(await page.getByRole('list', { name: 'Quick specs' }).count(), 0);
  assert.equal(await page.locator('[data-flow="buy-summary"]').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  // Notes open as small popovers next to what they explain: nothing moves, one at a time.
  const checked = page.getByText('It is not a test print', { exact: false });
  const allowed = page.getByText('Reselling or sharing the file', { exact: false });
  const buy = page.getByRole('button', { name: 'Buy now' });
  const askCheck = page.locator('[data-flow="buy-summary"]').getByRole('button', { name: 'What was checked?' });
  const askLicence = page.locator('[data-flow="buy-summary"]').getByRole('button', { name: 'What\u2019s allowed?' });
  assert.equal(await checked.isVisible(), false);
  const unopened = await buy.boundingBox();
  await askCheck.click();
  await checked.waitFor();
  assert.deepEqual(await buy.boundingBox(), unopened, 'opening a note does not move Buy now');
  const panel = await page.locator('[data-flow="info-popover"]:popover-open').boundingBox();
  assert.ok(panel.x >= 0 && panel.x + panel.width <= 1280 && panel.y >= 0 && panel.y + panel.height <= 800, `note is on screen: ${JSON.stringify(panel)}`);
  const mark = await askCheck.boundingBox();
  assert.ok(Math.abs(panel.y - (mark.y + mark.height)) < 24 || Math.abs((panel.y + panel.height) - mark.y) < 24, 'the note opens next to its button');
  assert.ok(mark.width >= 24 && mark.height >= 24, 'a comfortable target');
  await askLicence.click();
  await allowed.waitFor();
  await checked.waitFor({ state: 'hidden' });
  await page.keyboard.press('Escape');
  await allowed.waitFor({ state: 'hidden' });
  // No payment promise while the shop cannot take payment.
  assert.equal(await page.getByRole('list', { name: 'Payment' }).count(), 0);
  assert.equal(await page.getByRole('link', { name: 'File corrupted or not as described? We fix it or refund you.' }).getAttribute('href'), '/refund-policy');

  // The frame matches the renders, and nothing shows white around a picture.
  const stage = await page.locator('[data-flow="product-gallery"] > div').first().evaluate((el) => el.clientWidth / el.clientHeight);
  assert.ok(Math.abs(stage - 4 / 3) < 0.03, `gallery frame is not 4:3 (${stage})`);

  // The wider viewer still matches the renders on a common laptop screen: no strips beside the picture.
  await page.setViewportSize({ width: 1440, height: 900 });
  const wide = await page.locator('[data-flow="product-gallery"] > div').first().evaluate((el) => el.clientWidth / el.clientHeight);
  assert.ok(Math.abs(wide - 4 / 3) < 0.01, `gallery frame is not 4:3 at 1440x900 (${wide})`);
  await page.setViewportSize({ width: 1280, height: 800 });

  const order = await page.evaluate(() => {
    const top = (selector) => document.querySelector(selector)?.getBoundingClientRect().top;
    return { title: top('h1'), gallery: top('[data-flow="product-gallery"]'), price: top('[data-flow="product-price"]') };
  });
  assert.ok(order.price != null, 'the price is on the page');

  const gallery = page.locator('[data-flow="product-gallery"]');
  const thumbs = gallery.getByRole('group', { name: 'Product views' }).getByRole('button');
  assert.deepEqual(await thumbs.evaluateAll((b) => b.map((x) => x.getAttribute('aria-label'))),
    ['Show photo 1 of 2', 'Show photo 2 of 2', 'Show 3d model'], 'photos first, primary leading, then the model');
  assert.equal(await gallery.getAttribute('data-selected'), 'image');
  // The picture shows at once; the 3D engine is not loaded until asked for.
  assert.equal(await page.locator('[data-flow="model-viewer"]').count(), 0);
  await gallery.getByRole('button', { name: 'View in 3D' }).waitFor();

  await gallery.getByRole('button', { name: 'Show photo 1 of 2' }).click();
  assert.equal(await gallery.getAttribute('data-selected'), 'image');
  assert.equal(await gallery.locator('img[alt$="photo"]').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.match(await gallery.locator('img[alt$="photo"]').getAttribute('src'), /front\.svg$/, 'the primary photo is the first photo');
  await gallery.getByRole('button', { name: 'Show photo 2 of 2' }).click();
  assert.match(await gallery.locator('img[alt$="photo"]').getAttribute('src'), /side\.svg$/);
  assert.equal(await gallery.getByRole('button', { name: 'Show photo 2 of 2' }).getAttribute('aria-pressed'), 'true');

  const price = page.locator('[data-flow="product-price"]');
  assert.equal(await price.getAttribute('data-state'), 'chosen', 'a single-format listing has its format chosen already');
  assert.match(await price.innerText(), /₹199(?![d.])/);
  // Numbers are anchored and line up: a big tight price, quiet keys, strong values.
  const typeOf = (selector) => page.locator(selector).first().evaluate((el) => {
    const s = getComputedStyle(el);
    return { size: s.fontSize, weight: s.fontWeight, tracking: s.letterSpacing, figures: s.fontVariantNumeric, color: s.color };
  });
  const amount = await typeOf('[data-flow="product-price"] > p');
  assert.deepEqual([amount.size, amount.weight, amount.tracking, amount.figures], ['28px', '700', '-0.56px', 'tabular-nums']);
  const [key, value] = [await typeOf('.spec-table dt'), await typeOf('.spec-table dd')];
  assert.deepEqual([key.size, value.size, value.weight, value.figures], ['13px', '15px', '600', 'tabular-nums']);
  assert.notEqual(key.color, value.color);
  assert.equal((await typeOf('.spec-cells dd')).figures, 'tabular-nums');
  const about = await page.locator('#product-description').evaluate((el) => {
    const s = getComputedStyle(el);
    const probe = el.appendChild(Object.assign(document.createElement('span'), { textContent: '0'.repeat(10) }));
    probe.style.whiteSpace = 'nowrap';
    const ch = probe.getBoundingClientRect().width / 10;
    probe.remove();
    return { measure: parseFloat(s.maxWidth) / ch, leading: parseFloat(s.lineHeight) / parseFloat(s.fontSize) };
  });
  assert.ok(about.measure <= 61, `description measure is ${about.measure}ch`);
  assert.ok(Math.abs(about.leading - 1.65) < 0.01, `description line height ${about.leading}`);
  // What the buyer gets, once each, before paying.
  const included = await page.getByRole('region', { name: "What's included" }).innerText();
  for (const fact of ['1 × STL file (2 KB)', '80 × 120 × 160 mm', '357.3 cm³', 'Passed', 'Personal Use', 'Download after payment']) assert.ok(included.includes(fact), fact);
  const printing = await page.getByRole('region', { name: 'Printing specifications' }).innerText();
  for (const fact of ['PLA, PETG', '0.2 mm', 'Not required']) assert.ok(printing.includes(fact), fact);
  // One clear purchase order, no repeated seller line, nothing about shipping a file.
  const buttons = await page.locator('[data-flow="buy-box"] button').allInnerTexts();
  assert.deepEqual(buttons.map((t) => t.trim()).filter((t) => /^(Buy now|Add to cart)$/.test(t)), ['Add to cart', 'Buy now']);
  assert.equal(await page.getByText('Sold by', { exact: false }).count(), 0);
  assert.equal(await page.getByRole('link', { name: 'Shipping', exact: true }).locator('visible=true').count(), 1, 'only the footer links shipping');
  await page.getByRole('button', { name: 'Save to wishlist', exact: true }).waitFor();
  assert.equal(await page.getByText('0 ratings').count(), 0);
  const maker = page.getByRole('region', { name: 'Creator' });
  await maker.getByText('13 designs').waitFor();
  assert.equal(await maker.getByRole('link', { name: 'View profile' }).getAttribute('href'), '/creators/7');
  assert.match(await maker.innerText(), /13 designs, joined July 2026/);
  assert.equal(await maker.getByRole('link', { name: 'Report this listing' }).getAttribute('href'), '/grievances#report');
  assert.equal(await page.locator('[data-flow="buy-box"]').getByText('Report this listing').count(), 0, 'reporting is away from checkout');
  assert.equal(await page.getByRole('button', { name: /^Follow/ }).count(), 1);
  // No reviews yet: say so, and keep the form out of the way.
  const reviews = page.getByRole('region', { name: 'Reviews' });
  await reviews.getByText('No reviews yet.').waitFor();
  assert.equal(await reviews.getByRole('textbox').count(), 0);
  const ask = reviews.getByRole('link', { name: 'Sign in to write a review' });
  assert.equal(await ask.count(), 1);
  assert.deepEqual(await ask.evaluate((el) => [getComputedStyle(el).fontWeight, getComputedStyle(el).color === getComputedStyle(el.closest('p')).color]), ['400', true]);
  const row = page.getByRole('region', { name: 'More from gopuhardik' });
  assert.equal(await row.locator('.market-product').count(), 1, 'the creator\'s other design, not this one');
  assert.equal(await page.getByRole('button', { name: 'Add to cart', exact: true }).isEnabled(), true);

  const more = page.getByRole('button', { name: 'Read more' });
  assert.equal(await more.getAttribute('aria-expanded'), 'false');
  await more.click();
  assert.equal(await page.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded'), 'true');
  await page.getByRole('button', { name: 'Show less' }).click();

  // Reading further down, nothing follows the reader.
  await page.locator('#reviews').scrollIntoViewIfNeeded();
  const left = await page.getByRole('button', { name: 'Buy now' }).boundingBox();
  assert.ok(left.y + left.height < 64, `the buttons scroll away with the page: ${JSON.stringify(left)}`);
  assert.equal(await page.locator('[data-flow="buy-bar"]').isVisible(), false, 'no bottom bar on a wide screen');
  await page.evaluate(() => scrollTo(0, 0));

  // --- 3D viewer behaviour ----------------------------------------------------------
  await gallery.getByRole('button', { name: 'View in 3D' }).click();
  const viewer = page.locator('[data-flow="model-viewer"]');
  await viewer.waitFor();
  await page.waitForFunction(() => document.querySelector('[data-flow="model-viewer"]')?.getAttribute('data-state') === 'ready', null, { timeout: 20000 });
  // SMOKE_SHOTS=<folder> saves screenshots for a visual review; it changes nothing else.
  if (process.env.SMOKE_SHOTS) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/product-desktop.png` });
  }
  assert.equal(await viewer.getAttribute('data-spin'), 'on', 'it turns by itself at first');
  assert.equal(await viewer.getAttribute('data-zoom'), 'locked', 'the wheel still scrolls the page');

  const bounds = await viewer.boundingBox();
  const centre = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  await page.mouse.move(centre.x, centre.y);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(300);
  assert.ok((await page.evaluate(() => scrollY)) > before, 'wheel over a fresh viewer scrolls the page instead of zooming');

  await page.evaluate(() => scrollTo(0, 0));
  const fresh = await viewer.boundingBox();
  await page.mouse.click(fresh.x + fresh.width / 2, fresh.y + fresh.height / 2);
  assert.equal(await viewer.getAttribute('data-spin'), 'off', 'it stops turning once touched');
  assert.equal(await viewer.getAttribute('data-zoom'), 'live', 'and scroll-zoom is now live');

  const atRest = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, -200);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => scrollY), atRest, 'the page does not scroll while the viewer zooms');

  await page.mouse.move(2, 2);
  assert.equal(await viewer.getAttribute('data-zoom'), 'locked', 'moving away gives the page its wheel back');
  assert.equal(await viewer.getAttribute('data-spin'), 'off', 'and it does not start spinning again');

  await page.mouse.move(centre.x, centre.y);
  // Only zoom, fullscreen and settings are always on show.
  assert.equal(await viewer.getByRole('button', { name: 'Wireframe' }).count(), 0);
  assert.equal(await viewer.getByText('Polys', { exact: false }).count(), 0);
  await viewer.getByRole('button', { name: 'Fullscreen' }).waitFor();
  // The toolbar is inside the picture frame, not cut off below it.
  const clipped = await viewer.getByRole('button', { name: 'Viewer settings' }).evaluate(button => {
    const frame = button.closest('[data-flow="model-viewer"]').parentElement.closest('.overflow-hidden').getBoundingClientRect();
    return button.getBoundingClientRect().bottom - frame.bottom;
  });
  assert.ok(clipped <= 0, `viewer toolbar is cut off by ${clipped}px`);
  await viewer.getByRole('button', { name: 'Zoom in' }).click();
  await viewer.getByRole('button', { name: 'Viewer settings' }).click();
  await viewer.getByRole('button', { name: 'Wireframe' }).waitFor();
  await viewer.getByRole('button', { name: 'Reset view' }).click();
  await viewer.getByRole('button', { name: 'Spin automatically' }).click();
  assert.equal(await viewer.getAttribute('data-spin'), 'on', 'the spin toggle brings it back');
  assert.deepEqual(errors, [], 'no page errors');
  await context.close();

  // --- Reduced motion never spins -----------------------------------------------------
  const calm = await open('reduce');
  await calm.page.getByRole('button', { name: 'View in 3D' }).click();
  await calm.page.locator('[data-flow="model-viewer"]').waitFor();
  assert.equal(await calm.page.locator('[data-flow="model-viewer"]').getAttribute('data-spin'), 'off');
  await calm.context.close();

  // --- Phone width keeps everything on screen ---------------------------------------------
  const phone = await open('no-preference');
  await phone.page.setViewportSize({ width: 375, height: 812 });
  await phone.page.reload();
  await phone.page.getByRole('heading', { level: 1, name: 'QA dice tower' }).waitFor();
  assert.equal(await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll on a phone');
  // One column on a phone: name, then the viewer, then price and buttons.
  const stack = await phone.page.evaluate(() => ['h1', '[data-flow="product-gallery"]', '[data-flow="product-price"]'].map((q) => document.querySelector(q).getBoundingClientRect().top));
  assert.ok(stack[0] < stack[1] && stack[1] < stack[2], `phone order is name, viewer, price: ${stack}`);
  // Add to cart is on the first phone screen, so no bar yet. Reading on, the bar offers it,
  // and steps aside again for the real buttons.
  const bar = phone.page.locator('[data-flow="buy-bar"]');
  const real = await phone.page.locator('[data-flow="buy-box"]').getByRole('button', { name: 'Add to cart' }).boundingBox();
  assert.ok(real.y + real.height / 2 <= 812, `Add to cart shows on the first phone screen: ${real.y}`);
  assert.equal(await bar.count(), 0);
  await phone.page.locator('#reviews').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await bar.waitFor();
  assert.match(await bar.innerText(), /QA dice tower[\s\S]*₹199[\s\S]*Add to cart/);
  assert.equal(await bar.getByRole('button', { name: 'Buy now' }).count(), 0);
  await phone.page.locator('[data-flow="buy-box"]').getByRole('button', { name: 'Add to cart' }).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await bar.waitFor({ state: 'detached' });
  await phone.page.evaluate(() => scrollTo(0, 0));
  await phone.page.getByRole('button', { name: 'View in 3D' }).click();
  await phone.page.locator('[data-flow="model-viewer"][data-state="ready"]').waitFor({ timeout: 20000 });
  const targets = await phone.page.locator('[data-flow="model-viewer"] button').evaluateAll((buttons) => buttons.map((b) => Math.min(b.offsetWidth, b.offsetHeight)));
  assert.ok(targets.length >= 4 && targets.every((size) => size >= 44), `viewer buttons are touch sized: ${targets}`);
  if (process.env.SMOKE_SHOTS) await phone.page.screenshot({ path: `${process.env.SMOKE_SHOTS}/product-phone.png`, fullPage: true });
  await phone.context.close();

  // --- The heart saves in red, stays saved, and takes it back ---------------------------
  const shopper = await open('reduce', { signedIn: true, checkout: true });
  const heart = shopper.page.getByRole('button', { name: 'Save to wishlist', exact: true });
  const look = () => heart.evaluate((el) => [el.getAttribute('aria-pressed'), getComputedStyle(el).color, getComputedStyle(el.querySelector('svg')).fill]);
  const resting = await look();
  assert.equal(resting[0], 'false');
  assert.equal(resting[2], 'none');
  await heart.click();
  await shopper.page.waitForFunction(() => document.querySelector('.product-buy .wishlist-button')?.getAttribute('aria-pressed') === 'true');
  await shopper.page.mouse.move(2, 2);
  // The colour fades in over 200ms, so wait for it to arrive.
  await shopper.page.waitForFunction(() => getComputedStyle(document.querySelector('.product-buy .wishlist-button')).color === 'rgb(189, 39, 26)');
  assert.deepEqual(await look(), ['true', 'rgb(189, 39, 26)', 'rgb(189, 39, 26)']);
  if (process.env.SMOKE_SHOTS) await shopper.page.screenshot({ path: `${process.env.SMOKE_SHOTS}/product-saved.png` });
  await shopper.page.reload();
  await shopper.page.waitForFunction(() => document.querySelector('.product-buy .wishlist-button')?.getAttribute('aria-pressed') === 'true');
  await heart.click();
  await shopper.page.waitForFunction(() => document.querySelector('.product-buy .wishlist-button')?.getAttribute('aria-pressed') === 'false');
  assert.deepEqual(shopper.writes, [['POST', 9100], ['DELETE', 9100]]);
  // Payment methods are named only once the shop can take payment.
  assert.deepEqual(await shopper.page.getByRole('list', { name: 'Payment' }).getByRole('listitem').allInnerTexts(), ['UPI', 'Cards', 'Netbanking', 'Secure checkout']);
  await shopper.context.close();

  // --- The 3D preview needs nothing from other sites, and never spins for ever --------
  const lone = await open('reduce');
  const outside = [];
  await lone.context.route(/githack|githubusercontent|jsdelivr|unpkg|gstatic/, (route) => { outside.push(route.request().url()); return new Promise(() => {}); });
  // Hold the viewer's code back, to see what the shopper sees at once after asking for 3D.
  await lone.page.route('**/_next/static/**/*.js', async (route) => { await new Promise((resolve) => setTimeout(resolve, 2500)); await route.continue(); });
  await lone.page.getByRole('button', { name: 'View in 3D' }).click();
  await lone.page.locator('[data-flow="product-gallery"]').getByRole('status').filter({ hasText: 'Loading 3D preview' }).waitFor({ timeout: 1500 });
  await lone.page.locator('[data-flow="model-viewer"][data-state="ready"]').waitFor({ timeout: 30000 });
  assert.deepEqual(outside, [], 'the viewer asks no third party for anything');
  await lone.context.close();

  const model = { answer: false };
  const slow = await open('reduce', { model });
  // The audience popup opens on its own after 15 seconds and would cover this wait.
  await slow.page.evaluate(() => localStorage.setItem('3dv_audience_until', String(Date.now() + 86_400_000)));
  await slow.page.reload();
  await slow.page.getByRole('heading', { level: 1, name: 'QA dice tower' }).waitFor();
  await slow.page.getByRole('button', { name: 'View in 3D' }).click();
  await slow.page.getByRole('alert').filter({ hasText: '3D preview unavailable' }).waitFor({ timeout: 30000 });
  const slowStage = slow.page.locator('[data-flow="product-gallery"]');
  await slow.page.getByRole('button', { name: 'View the picture instead' }).click();
  assert.equal(await slowStage.getAttribute('data-selected'), 'image');
  await slowStage.getByRole('button', { name: 'Show 3d model' }).click();
  model.answer = true;
  await slow.page.getByRole('button', { name: 'Try again' }).click();
  await slow.page.locator('[data-flow="model-viewer"][data-state="ready"]').waitFor({ timeout: 30000 });
  assert.equal(await slow.page.getByRole('alert').filter({ hasText: '3D preview unavailable' }).count(), 0);
  await slow.context.close();

  console.log('product-page-smoke: ok');
} finally {
  await browser.close();
}
