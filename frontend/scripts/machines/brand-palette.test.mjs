// Brand palette ("Ash & Ink"): an ash page (#EAEAE8) with white plinths, and one action colour,
// ink (#141414). There is no brand hue: the old accent steps (ember) are now a second ink scale
// so call sites do not change, and colour is reserved for status (success, warning, error).
// Token names stay violet / ember / slate; only their values changed. These tests pin the
// anchors and the WCAG AA pairs the UI actually renders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { loadTs } from '../load-ts.mjs';

const { BRAND_COLORS } = await loadTs('src/lib/brand.ts');

const lightCss = readFileSync(new URL('../../src/app/globals.css', import.meta.url), 'utf8');
const darkCss = readFileSync(new URL('../../src/styles/marketplace/tokens.css', import.meta.url), 'utf8');

function scale(css, hue) {
  const out = {};
  for (const m of css.matchAll(new RegExp(`--color-${hue}-(\\d+):\\s*(#[0-9A-Fa-f]{6})`, 'g'))) {
    out[Number(m[1])] = m[2].toUpperCase();
  }
  return out;
}
// Dark values live inside `.dark, .theme-ink { ... }` blocks in tokens.css.
const darkBlocks = [...darkCss.matchAll(/\.dark(?:,\s*\.theme-ink)?\s*\{([^}]*)\}/g)].map((m) => m[1]).join('\n');
// The portal accent overrides sit at the end of globals.css; the base scales are everything before them.
const [baseCss, portalCss] = lightCss.split('/* Portal identity');
const L = { violet: scale(baseCss, 'violet'), ember: scale(baseCss, 'ember'), slate: scale(baseCss, 'slate') };
const LA = scale(lightCss, 'amber');
const D = { violet: scale(darkBlocks, 'violet'), ember: scale(darkBlocks, 'ember'), slate: scale(darkBlocks, 'slate') };
const LR = scale(lightCss, 'red');
const DR = scale(darkBlocks, 'red');
const DA = scale(darkBlocks, 'amber');

const IVORY = '#F2F2F0'; // --band-fg, type on the ink bands
const INK = '#141414';
const WHITE = '#FFFFFF';
const BAND_MUTED = '#B5B5B1'; // --band-muted, text on the ink bands (day)

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const atLeast = (fg, bg, min, label) =>
  assert.ok(contrast(fg, bg) >= min, `${label}: ${fg} on ${bg} is ${contrast(fg, bg).toFixed(2)}, needs ${min}`);

test('every scale has all 12 steps in light and dark', () => {
  for (const [mode, s] of Object.entries({ L, D })) {
    for (const [hue, steps] of Object.entries(s)) {
      assert.equal(Object.keys(steps).length, 12, `${mode} ${hue}`);
    }
  }
});

test('the brand constants are declared as fixed tokens', () => {
  for (const [name, hex] of [['ink', '#141414'], ['ivory', '#F2F2F0'], ['stone', '#DEDEDB'], ['charcoal', '#3A3A3A'], ['white', '#FFFFFF'], ['muted-text', '#62625F']]) {
    assert.match(lightCss, new RegExp(`--color-${name}:\\s*${hex}`, 'i'), name);
  }
  assert.match(lightCss, /--color-vermilion:\s*var\(--color-ember-9\)/);
});

test('anchors: ash page, stone border, ink action, deep ink at night', () => {
  assert.equal(L.slate[1], '#EAEAE8');
  assert.equal(L.slate[4], '#CFCFCB');
  assert.equal(L.slate[8], '#858581');
  assert.equal(L.slate[11], '#575754');
  assert.equal(L.slate[12], '#141414');
  assert.equal(L.violet[9], '#141414');
  assert.equal(L.ember[9], '#141414');
  assert.equal(D.violet[9], '#EDEDEB');
  assert.equal(D.ember[9], '#EDEDEB');
  assert.equal(D.slate[1], '#141414');
  assert.equal(D.slate[2], '#1F1F1F');
  assert.equal(D.slate[5], '#363636');
  assert.equal(D.slate[12], '#EDEDEB');
});

test('brand.ts records the same anchors', () => {
  assert.equal(BRAND_COLORS.violet.hex, '#141414');
  assert.equal(BRAND_COLORS.ember.hex, '#141414');
  assert.equal(BRAND_COLORS.slate.hex, '#EAEAE8');
  assert.equal(BRAND_COLORS.stone.hex, '#DEDEDB');
  assert.equal(BRAND_COLORS.charcoal.hex, '#3A3A3A');
  assert.equal(BRAND_COLORS.white.hex, '#FFFFFF');
  assert.equal(BRAND_COLORS.mutedText.hex, '#62625F');
});

test('the accent scale carries no brand hue: ember is neutral in light and dark', () => {
  const sat = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return Math.max(r, g, b) - Math.min(r, g, b);
  };
  for (const [label, scl] of [['light', L.ember], ['dark', D.ember], ['light violet', L.violet], ['dark violet', D.violet]]) {
    for (const [step, hex] of Object.entries(scl)) assert.ok(sat(hex) <= 6, `${label} step ${step} ${hex} is tinted`);
  }
});

test('light mode text and solid fills pass WCAG AA', () => {
  atLeast(WHITE, L.violet[9], 4.5, 'action button: white on ink');
  atLeast(WHITE, L.violet[10], 4.5, 'action hover');
  atLeast(WHITE, L.ember[9], 4.5, 'conversion button: white on ink');
  atLeast(L.violet[9], L.violet[3], 4.5, 'digital pill: ink on tint');
  atLeast(L.slate[11], WHITE, 4.5, 'muted text on the plinth');
  atLeast(L.slate[12], WHITE, 7, 'body text on the plinth');
  atLeast('#3A3A3A', WHITE, 7, 'secondary text on the plinth');
  atLeast('#3A3A3A', L.slate[1], 7, 'secondary text on ash');
  atLeast(L.violet[11], WHITE, 4.5, 'primary ink on the plinth');
  atLeast(L.violet[11], L.slate[1], 4.5, 'primary ink on ash');
  atLeast(L.violet[11], L.violet[3], 4.5, 'primary ink on primary surface');
  atLeast(L.slate[12], L.slate[1], 7, 'body text');
  atLeast(L.slate[11], L.slate[1], 4.5, 'muted text on ash');
  atLeast(L.slate[11], L.slate[3], 4.5, 'muted text on the muted surface');
  atLeast(L.slate[11], L.slate[4], 4.5, 'muted text on the border tone');
  atLeast(L.slate[12], L.slate[4], 7, 'chip text on the border tone');
  atLeast(L.slate[10], WHITE, 4.5, 'muted-text brand token on white (placeholders, icons)');
  atLeast(L.violet[9], L.slate[1], 3, 'focus ring / accent');
  atLeast(L.slate[8], WHITE, 3, 'input border on the plinth (1.4.11)');
  atLeast(L.slate[8], L.slate[1], 3, 'input border on ash (1.4.11)');
});

test('the saved heart is red and visible against every surface it sits on', () => {
  assert.match(lightCss + darkCss, /--store-heart:\s*#D1242F/);
  assert.match(darkCss, /\.dark\s*\{[^}]*--store-heart:\s*#F2616B/);
  atLeast('#D1242F', WHITE, 3, 'saved heart on a white card (1.4.11)');
  atLeast('#D1242F', L.slate[1], 3, 'saved heart on ash (1.4.11)');
  atLeast('#F2616B', D.slate[2], 3, 'saved heart on a night card (1.4.11)');
  atLeast('#F2616B', D.slate[1], 3, 'saved heart on the night page (1.4.11)');
});

// Ink is the brand; colour carries meaning. Each functional colour is a token, used by its job only.
test('functional colours: stars, info buttons and the saved heart are visible on every surface they sit on', () => {
  assert.match(darkCss, /--store-star:\s*#9E7700/);
  assert.match(darkCss, /--store-info:\s*#1A56B8/);
  for (const [name, fg] of [['star', '#9E7700'], ['info', '#1A56B8']]) {
    atLeast(fg, WHITE, 3, `${name} on a white card (1.4.11)`);
    atLeast(fg, L.slate[1], 3, `${name} on ash (1.4.11)`);
  }
  for (const [name, fg] of [['star', '#EAB308'], ['info', '#7FA8F2']]) {
    atLeast(fg, D.slate[2], 3, `${name} on a night card (1.4.11)`);
    atLeast(fg, D.slate[1], 3, `${name} on the night page (1.4.11)`);
  }
});

test('text links are blue and pass AA as text on every surface', () => {
  assert.match(lightCss, /a\[class~="underline"\][^{]*\{\s*color:\s*var\(--store-info\)/);
  assert.match(darkCss, /--store-info-hover:\s*#123F8C/);
  assert.match(darkCss, /\.dark\s*\{[^}]*--store-info-hover:\s*#A6C4F7/);
  for (const fg of ['#1A56B8', '#123F8C']) {
    atLeast(fg, WHITE, 4.5, `link ${fg} on white`);
    atLeast(fg, L.slate[1], 4.5, `link ${fg} on ash`);
    atLeast(fg, L.slate[3], 4.5, `link ${fg} on the muted surface`);
  }
  for (const fg of ['#7FA8F2', '#A6C4F7']) {
    atLeast(fg, D.slate[1], 4.5, `link ${fg} on the night page`);
    atLeast(fg, D.slate[2], 4.5, `link ${fg} on a night card`);
  }
});

test('status ink passes AA wherever it is text: passed checks, warnings, the discount line', () => {
  const LG = scale(lightCss, 'green');
  const DG = scale(darkBlocks, 'green');
  atLeast(LG[11], WHITE, 4.5, 'success ink on white');
  atLeast(LG[11], L.slate[1], 4.5, 'success ink on ash');
  atLeast(DG[11], D.slate[1], 4.5, 'success ink on the night page');
  atLeast(LA[11], LA[3], 4.5, 'Soon tag: warning ink on its tint');
  atLeast(DA[11], DA[3], 4.5, 'Soon tag at night');
});

test('the ink bands (hero, footer) pass AA with light type', () => {
  atLeast(IVORY, '#161616', 7, 'band headline on the ink band');
  atLeast(BAND_MUTED, '#161616', 4.5, 'band muted text on the ink band');
  atLeast(D.slate[11], '#161616', 4.5, 'night-scale muted text on the ink band');
  atLeast(D.violet[9], '#161616', 7, 'conversion button fill inside a band');
  atLeast(INK, D.ember[9], 4.5, 'button label inside a band');
});

test('dark mode text and solid fills pass WCAG AA', () => {
  const page = D.slate[1];
  atLeast(INK, D.violet[9], 4.5, 'action button: ink on light fill');
  atLeast(INK, D.ember[9], 4.5, 'conversion button: ink on light fill');
  atLeast(D.violet[11], page, 4.5, 'primary ink on page');
  atLeast(D.violet[11], D.violet[3], 4.5, 'primary ink on primary surface');
  atLeast(D.slate[12], page, 7, 'body text on deep ink');
  atLeast(D.slate[12], D.slate[2], 7, 'body text on a card');
  atLeast(D.slate[11], page, 4.5, 'muted text');
  atLeast(D.slate[11], D.slate[2], 4.5, 'muted text on card');
  atLeast(D.slate[11], D.slate[3], 4.5, 'muted text on muted surface');
  atLeast(D.violet[9], page, 3, 'focus ring / accent');
  atLeast(D.slate[8], D.slate[2], 3, 'input border on card (1.4.11)');
  atLeast(D.slate[8], page, 3, 'input border on page (1.4.11)');
  atLeast(D.slate[12], D.violet[8], 4.5, 'printed tile text on the deep step');
});

test('dark store action ink is Ink Black', () => {
  assert.match(darkCss, /\.dark\s*\{[^}]*--store-action-ink:\s*#141414/);
});

test('solid action fills declare a foreground in both modes (white in day, ink at night)', () => {
  assert.match(lightCss, /--color-ember-foreground:\s*var\(--on-solid-ember\)/);
  assert.match(lightCss, /:root\s*\{[^}]*--on-solid-ember:\s*#FFFFFF/);
  assert.match(lightCss, /\.dark,\s*\.theme-ink\s*\{[^}]*--on-solid-ember:\s*#141414/);
});

// Vermilion and warning amber are fill colours. Text and solid selected borders use the -ink step;
// translucent tints stay decorative.
test('no bare text-ember/text-warning or solid border-ember in src', () => {
  const root = new URL('../../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(tsx?|css)$/.test(name)) {
        readFileSync(full, 'utf8').split('\n').forEach((line, i) => {
          if (/text-(ember|warning)(?![-\w])|border-ember(?![-\w/])/.test(line)) hits.push(`${full}:${i + 1}`);
        });
      }
    }
  };
  walk(root);
  assert.deepEqual(hits, []);
});

// Portals share the storefront palette: moss is success status only, and
// decorative page/KPI icons are ink, never vermilion ink.
test('portals use no moss identity and no vermilion-ink icons', () => {
  const src = new URL('../../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(name)) files.push(full);
    }
  };
  for (const d of ['app/creator', 'app/partner', 'app/admin', 'components/partner', 'components/creator']) walk(join(src, d));
  files.push(join(src, 'components/layout/sidebar.tsx'), join(src, 'components/shared/stat-card.tsx'));
  const hits = [];
  for (const f of files) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/moss/.test(line) || /<[A-Z]\w*[^>]*className="[^"]*text-ember-ink/.test(line)) hits.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});

// Status colours are the only chromatic colours left, so they must stay chromatic: an error or a
// warning can never be mistaken for ink. They also always carry an icon or words.
test('status colours stay chromatic against the neutral ink scale', () => {
  const sat = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return Math.max(r, g, b) - Math.min(r, g, b);
  };
  for (const [label, scl] of [['light red', LR], ['dark red', DR], ['light amber', LA], ['dark amber', DA]]) {
    for (const step of [9, 11]) assert.ok(sat(scl[step]) >= 60, `${label} step ${step} ${scl[step]} is too grey`);
  }
});

test('error red passes AA as a fill and as text', () => {
  atLeast(WHITE, LR[9], 4.5, 'destructive button (white on crimson)');
  atLeast(LR[11], L.slate[1], 4.5, 'error text on ash');
  atLeast(LR[11], LR[3], 4.5, 'error text on its tint');
  atLeast(INK, DR[9], 4.5, 'destructive button at night (ink on crimson)');
  atLeast(DR[11], D.slate[1], 4.5, 'error text at night');
  atLeast(DR[11], DR[3], 4.5, 'error text on its tint at night');
});

test('warning ink passes AA on page and warning surface', () => {
  atLeast(LA[11], L.slate[1], 4.5, 'light warning ink on page');
  atLeast(LA[11], LA[3], 4.5, 'light warning ink on surface');
  atLeast(DA[11], D.slate[1], 4.5, 'dark warning ink on page');
  atLeast(DA[11], DA[3], 4.5, 'dark warning ink on surface');
});

test('dark printed format uses the deep step, not the bright button fill', () => {
  assert.match(darkCss, /--format-physical:\s*var\(--color-violet-8\);\s*--format-physical-ink:\s*var\(--color-slate-12\)/);
});

// Ash page, white plinths, and a neutral picture stage: no colour block behind products.
test('the page is ash, cards are white, and the picture stage is neutral', () => {
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  assert.match(lightCss, /--surface-card:\s*#FFFFFF/);
  assert.match(darkCss, /--store-image-surface:\s*var\(--color-slate-1\)/);
  const [r, g, b] = channels(L.slate[1]);
  assert.ok((Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b) < 0.1, 'stage is barely saturated');
});

const storefrontCss = () => readFileSync(new URL('../../src/styles/marketplace/storefront.css', import.meta.url), 'utf8');
const ruleOf = (css, selector) => css.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))[1];

test('printed and digital card tags each have their own colour treatment', () => {
  const css = storefrontCss();
  for (const [selector, format] of [['\\.market-product-badge--physical', 'physical'], ['\\.market-product-badge--digital', 'digital']]) {
    const rule = ruleOf(css, selector);
    assert.match(rule, new RegExp(`background:\\s*var\\(--format-${format}\\)`), selector);
    assert.match(rule, new RegExp(`color:\\s*var\\(--format-${format}-ink\\)`), selector);
  }
});

test('Featured badge is a soft neutral tag with ink text', () => {
  const rule = ruleOf(storefrontCss(), '\\.market-product-featured');
  assert.match(rule, /background:\s*var\(--color-ember-surface\)/);
  assert.match(rule, /color:\s*var\(--color-ember-ink\)/);
});

// Ink is the single action colour: the conversion button, default button and outline all draw from it.
test('the conversion button uses the cta token; default and outline buttons keep their own variants', () => {
  const button = readFileSync(new URL('../../src/components/ui/button.tsx', import.meta.url), 'utf8');
  assert.match(button, /cta:\s*"bg-cta text-cta-foreground hover:bg-cta-hover"/);
  assert.match(button, /buy:\s*"bg-cta text-cta-foreground hover:bg-cta-hover"/);
  assert.match(button, /default:\s*\n?\s*"bg-primary text-primary-foreground/);
  assert.match(button, /outline:\s*\n?\s*"border border-foreground bg-transparent text-foreground/);
  assert.doesNotMatch(button, /outline:[^\n]*bg-cta/);
});

test('the active category has an ink indicator and idle chips use the border tone', () => {
  const css = storefrontCss();
  assert.match(css, /\.chip-row--chips \.category-chip\[aria-current="page"\]::before\s*\{[^}]*background:\s*var\(--color-vermilion\)/);
  assert.match(css, /\.chip-row--tabs \.category-chip\[aria-current="page"\]\s*\{[^}]*border-bottom-color:\s*var\(--color-vermilion\)/);
  assert.match(css, /\.chip-row--chips \.category-chip\s*\{\s*background:\s*var\(--color-slate-4\)/);
});

test('the hero and the footer are ink bands', () => {
  const hero = readFileSync(new URL('../../src/components/marketplace/home-hero.tsx', import.meta.url), 'utf8');
  const footer = readFileSync(new URL('../../src/components/layout/footer.tsx', import.meta.url), 'utf8');
  assert.match(hero, /className="home-hero theme-ink"/);
  assert.match(footer, /<footer className="theme-ink/);
  assert.match(darkCss, /--band-bg:\s*#161616/);
  assert.match(darkCss, /--band-fg:\s*#F2F2F0/);
});

test('type tokens exist for display, section, title, body, label, price and button', () => {
  for (const t of ['--type-display', '--type-section', '--type-title', '--type-body', '--type-label', '--type-price', '--type-button']) {
    assert.match(darkCss, new RegExp(`${t}:`), t);
  }
  assert.match(darkCss, /--type-display:\s*clamp\(/);
});

// Each portal carries one filament accent through the violet (primary) steps, set by data-portal.
// Creator plum and partner teal must clear AA as a button fill (white or ink text), as ink on its
// own surface, and as the active-nav tint, in day and night.
test('portal accents (creator plum, partner teal) are AA in day and night', () => {
  // Find "<selector> {" by plain text, then take the body up to the closing brace.
  const read = (selector) => {
    const lines = portalCss.split(String.fromCharCode(10)).map((l) => l.trimEnd());
    const at = lines.indexOf(selector + ' {');
    assert.ok(at >= 0, selector);
    return scale(lines.slice(at, lines.indexOf('}', at)).join(' '), 'violet');
  };
  const cases = [
    ['creator day', read('[data-portal="creator"]'), WHITE],
    ['partner day', read('[data-portal="partner"]'), WHITE],
    ['creator night', read('.dark [data-portal="creator"]'), INK],
    ['partner night', read('.dark [data-portal="partner"]'), INK],
  ];
  for (const [label, v, onSolid] of cases) {
    atLeast(onSolid, v[9], 4.5, `${label}: text on the accent fill`);
    atLeast(v[11], v[3], 4.5, `${label}: accent ink on its surface`);
    atLeast(v[10], v[3], 4.5, `${label}: hover fill on its surface`);
  }
});

test('every portal shell sets data-portal and admin keeps an ink rail', () => {
  const read = (f) => readFileSync(new URL(`../../src/components/layout/${f}`, import.meta.url), 'utf8');
  assert.match(read('studio-shell.tsx'), /data-portal="creator"/);
  assert.match(read('console-shell.tsx'), /data-portal="partner"/);
  assert.match(read('admin-shell.tsx'), /data-portal="admin"/);
  assert.match(read('admin-shell.tsx'), /<Sidebar links=\{adminLinks\} band \/>/);
  assert.match(read('sidebar.tsx'), /band \? "theme-ink"/);
});

test('text links stay blue but never inside the sidebar or a nav bar', () => {
  assert.match(lightCss, /a\.text-primary-ink:not\(aside a, nav a\)/);
});

// The wordmark's "&3d" is spool blue (the same blue as links). It must stay readable on the ash
// page and on the ink bands, and the generated icons must not keep the retired vermilion.
test('the logo accent is blue and readable on ash and on ink', () => {
  assert.match(darkCss, /--logo-accent:\s*#1A56B8/);
  assert.match(darkBlocks + darkCss.split('.theme-ink {')[1], /--logo-accent:\s*#7FA8F2/);
  atLeast('#1A56B8', '#EAEAE8', 4.5, 'logo accent on the ash page');
  atLeast('#7FA8F2', '#161616', 4.5, 'logo accent on the ink band');
  atLeast('#7FA8F2', '#141414', 4.5, 'logo accent on the night page');
  for (const f of ['icon.tsx', 'apple-icon.tsx', 'opengraph-image.tsx']) {
    const src = readFileSync(new URL('../../src/app/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /E34234|F5F0E8|#171717/i, f);
    assert.match(src, /1A56B8|7FA8F2/i, f);
  }
});

// Functional colour: a creator's name and the "browse" links are clickable, so they carry the
// link blue everywhere, including on the ink bands, where the blue steps up to its night tone.
test('creator bylines and text links use the link blue', () => {
  const store = readFileSync(new URL('../../src/styles/marketplace/storefront.css', import.meta.url), 'utf8');
  const tokens = readFileSync(new URL('../../src/styles/marketplace/tokens.css', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../../src/app/marketplace/[id]/page.tsx', import.meta.url), 'utf8');
  assert.match(store, /\.market-text-link \{ color: var\(--store-info\); \}/);
  assert.match(store, /\.market-product-creator a \{ color: var\(--store-info\)/);
  assert.match(page, /data-flow="creator-link" className="[^"]*text-info-ink/);
  assert.doesNotMatch(page, /data-flow="creator-link" className="text-foreground/);
  const band = tokens.split('.theme-ink {').pop();
  assert.match(band, /--store-info:\s*#7FA8F2/);
  atLeast('#7FA8F2', '#161616', 4.5, 'link blue on the ink band');
});
