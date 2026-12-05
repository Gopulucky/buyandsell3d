// Brand palette ("Ink & Vermilion" on warm paper): Warm Ivory page and White cards (60%), Ink
// Black (30%: headings, neutral solids, the hero and footer bands), Vermilion (10%: the one
// conversion button, the active-category dot, rules, the wordmark). Token names stay violet /
// ember / slate so call sites do not change; only their values do. These tests pin the anchors
// and the WCAG AA pairs the UI actually renders.
//
// Vermilion #E34234 is only 3.6:1 against Ivory, so a fill that carries text uses step 10
// (#D22B1D, Ivory on it 4.5:1), text uses step 11, and the exact brand value (step 9) is for
// non-text: rules, dots, graphics and display type (3:1 is enough there).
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
const L = { violet: scale(lightCss, 'violet'), ember: scale(lightCss, 'ember'), slate: scale(lightCss, 'slate') };
const LA = scale(lightCss, 'amber');
const D = { violet: scale(darkBlocks, 'violet'), ember: scale(darkBlocks, 'ember'), slate: scale(darkBlocks, 'slate') };
const LR = scale(lightCss, 'red');
const DR = scale(darkBlocks, 'red');
const DA = scale(darkBlocks, 'amber');

const IVORY = '#F5F0E8';
const INK = '#171717';
const WHITE = '#FFFFFF';
const BAND_MUTED = '#CFC8BC'; // --band-muted, text on the ink bands (day)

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

test('the seven brand colours are declared as fixed tokens', () => {
  for (const [name, hex] of [['ink', '#171717'], ['ivory', '#F5F0E8'], ['vermilion', null], ['stone', '#E8E0D5'], ['charcoal', '#343434'], ['white', '#FFFFFF'], ['muted-text', '#77716A']]) {
    assert.match(lightCss, new RegExp(`--color-${name}:\\s*${hex ?? 'var\\(--color-ember-9\\)'}`, 'i'), name);
  }
});

test('anchors: Ivory page, Soft Stone, Ink, Vermilion, deep ink at night', () => {
  assert.equal(L.slate[1], '#F5F0E8');
  assert.equal(L.slate[4], '#E8E0D5');
  assert.equal(L.slate[9], '#77716A');
  assert.equal(L.slate[11], '#68625B');
  assert.equal(L.slate[12], '#171717');
  assert.equal(L.violet[9], '#171717');
  assert.equal(L.violet[10], '#343434');
  assert.equal(L.ember[9], '#E34234');
  assert.equal(L.ember[10], '#D22B1D');
  assert.equal(L.ember[11], '#BD271A');
  assert.equal(L.ember[3], '#FDE9E5');
  assert.equal(D.violet[9], '#F5F0E8');
  assert.equal(D.ember[9], '#E34234');
  assert.equal(D.ember[10], '#E54F42');
  assert.equal(D.slate[1], '#121212');
  assert.equal(D.slate[2], '#1A1A1A');
  assert.equal(D.slate[5], '#343434');
  assert.equal(D.slate[12], '#F5F0E8');
});

test('brand.ts records the same anchors', () => {
  assert.equal(BRAND_COLORS.violet.hex, '#171717');
  assert.equal(BRAND_COLORS.ember.hex, '#E34234');
  assert.equal(BRAND_COLORS.slate.hex, '#F5F0E8');
  assert.equal(BRAND_COLORS.stone.hex, '#E8E0D5');
  assert.equal(BRAND_COLORS.charcoal.hex, '#343434');
  assert.equal(BRAND_COLORS.white.hex, '#FFFFFF');
  assert.equal(BRAND_COLORS.mutedText.hex, '#77716A');
});

test('the exact brand Vermilion is for non-text only: it fails 4.5:1 with Ivory text, so fills use step 10', () => {
  assert.ok(contrast(IVORY, L.ember[9]) < 4.5, 'if this ever passes, step 10 is no longer needed');
  atLeast(IVORY, L.ember[10], 4.5, 'conversion button: Ivory on vermilion fill');
  atLeast(IVORY, L.ember[11], 4.5, 'conversion button hover');
  atLeast(L.ember[9], INK, 3, 'vermilion full stop / rule on the ink band (large type, graphics)');
  atLeast(L.ember[9], L.slate[1], 3, 'vermilion dot / underline on Ivory (1.4.11)');
});

test('light mode text and solid fills pass WCAG AA', () => {
  atLeast(IVORY, L.violet[9], 4.5, 'neutral solid button: Ivory on ink');
  atLeast(IVORY, L.violet[10], 4.5, 'neutral solid hover (charcoal)');
  atLeast(L.violet[9], L.violet[3], 4.5, 'digital pill: ink on tint');
  atLeast(IVORY, L.violet[9], 4.5, 'printed pill: Ivory on ink');
  atLeast(L.slate[11], WHITE, 4.5, 'muted text on card');
  atLeast(L.slate[12], WHITE, 7, 'body text on card');
  atLeast('#343434', WHITE, 7, 'Charcoal product information on card');
  atLeast('#343434', L.slate[1], 7, 'Charcoal product information on Ivory');
  atLeast(L.violet[11], WHITE, 4.5, 'primary ink on card');
  atLeast(L.violet[11], L.slate[1], 4.5, 'primary ink on page');
  atLeast(L.violet[11], L.violet[3], 4.5, 'primary ink on primary surface');
  atLeast(L.ember[11], L.slate[1], 4.5, 'vermilion text on page');
  atLeast(L.ember[11], WHITE, 4.5, 'vermilion text on card (saved heart)');
  atLeast(L.ember[11], L.ember[3], 4.5, 'Featured tag: vermilion ink on its tint');
  atLeast(L.slate[12], L.slate[1], 7, 'body text');
  atLeast(L.slate[11], L.slate[1], 4.5, 'muted text on Ivory');
  atLeast(L.slate[11], L.slate[3], 4.5, 'muted text on the muted surface');
  atLeast(L.slate[11], L.slate[4], 4.5, 'muted text on Soft Stone');
  atLeast(L.slate[12], L.slate[4], 7, 'chip text on Soft Stone');
  atLeast(L.slate[9], WHITE, 4.5, 'brand Muted Text #77716A on white (placeholders, icons)');
  atLeast(L.violet[9], L.slate[1], 3, 'focus ring / accent');
  atLeast(L.slate[8], WHITE, 3, 'input border on card (1.4.11)');
  atLeast(L.slate[8], L.slate[1], 3, 'input border on page (1.4.11)');
  atLeast(L.ember[11], L.slate[1], 3, 'selected vermilion border (1.4.11)');
  atLeast(L.ember[10], L.slate[1], 3, 'vermilion outline hover (1.4.11)');
});

test('the ink bands (hero, footer) pass AA with Ivory type', () => {
  atLeast(IVORY, INK, 7, 'Ivory headline on Ink Black');
  atLeast(BAND_MUTED, INK, 4.5, 'band muted text on Ink Black');
  atLeast(IVORY, L.ember[10], 4.5, 'conversion button on the band');
  atLeast(L.ember[10], INK, 3, 'conversion button edge against the band (1.4.11)');
  atLeast(D.slate[11], INK, 4.5, 'night-scale muted text on Ink Black (band tokens)');
});

test('dark mode text and solid fills pass WCAG AA', () => {
  const page = D.slate[1];
  atLeast(INK, D.violet[9], 4.5, 'neutral solid button: ink on Ivory');
  atLeast(INK, D.ember[10], 4.5, 'conversion button: ink on vermilion fill');
  atLeast(INK, D.ember[11], 4.5, 'conversion button hover');
  atLeast(D.violet[11], page, 4.5, 'primary ink on page');
  atLeast(D.violet[11], D.violet[3], 4.5, 'primary ink on primary surface');
  atLeast(D.ember[11], page, 4.5, 'vermilion text on page');
  atLeast(D.ember[11], D.slate[2], 4.5, 'vermilion text on card');
  atLeast(D.ember[11], D.ember[3], 4.5, 'vermilion ink on its tint');
  atLeast(D.slate[12], page, 7, 'Ivory body text on deep ink');
  atLeast(D.slate[12], D.slate[2], 7, 'Ivory body text on a charcoal card');
  atLeast(D.slate[11], page, 4.5, 'muted text');
  atLeast(D.slate[11], D.slate[2], 4.5, 'muted text on card');
  atLeast(D.slate[11], D.slate[3], 4.5, 'muted text on muted surface');
  atLeast(D.violet[9], page, 3, 'focus ring / accent');
  atLeast(D.slate[8], D.slate[2], 3, 'input border on card (1.4.11)');
  atLeast(D.slate[8], page, 3, 'input border on page (1.4.11)');
  atLeast(D.ember[9], page, 3, 'vermilion dot / underline (1.4.11)');
  atLeast(D.slate[12], D.violet[8], 4.5, 'printed tile text on the deep step');
});

test('dark store action ink is Ink Black', () => {
  assert.match(darkCss, /\.dark\s*\{[^}]*--store-action-ink:\s*#171717/);
});

test('solid vermilion fills declare a foreground in both modes (Ivory in day, ink at night)', () => {
  assert.match(lightCss, /--color-ember-foreground:\s*var\(--on-solid-ember\)/);
  assert.match(lightCss, /:root\s*\{[^}]*--on-solid-ember:\s*#F5F0E8/);
  assert.match(lightCss, /\.dark,\s*\.theme-ink\s*\{[^}]*--on-solid-ember:\s*#171717/);
  // Inside an ink band the conversion button keeps its day look (Ivory on #D22B1D).
  assert.match(darkCss, /\.theme-ink\s*\{[^}]*--color-ember-10:\s*#D22B1D/);
  assert.match(lightCss, /\.dark,\s*\.theme-ink\s*\{[^}]*\}\s*[^{}]*\.theme-ink\s*\{\s*--on-solid-ember:\s*#F5F0E8/);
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

// Smallest distance round the colour wheel, in degrees.
const hue = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const hueGap = (a, b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };

test('warning amber stays visibly apart from the vermilion accent', () => {
  for (const [label, amber, ember] of [['light', LA, L.ember], ['dark', DA, D.ember]]) {
    for (const step of [9, 10, 11]) {
      const gap = hueGap(amber[step] ?? amber[9], ember[step]);
      assert.ok(gap >= 15, `${label} step ${step}: ${amber[step]} vs ${ember[step]} hue gap ${gap.toFixed(1)}`);
    }
  }
});

// Vermilion is at about 5 degrees on the wheel. The error red is a crimson (about 346 degrees), so
// an error never reads as the brand accent and the accent never reads as an error. Errors also
// always carry an icon or words, never colour alone.
test('error red (crimson) stays visibly apart from the vermilion accent', () => {
  for (const [label, red, ember] of [['light', LR, L.ember], ['dark', DR, D.ember]]) {
    for (const step of [9, 11]) {
      if (!red[step]) continue;
      const gap = hueGap(red[step], ember[step]);
      assert.ok(gap >= 15, `${label} step ${step}: ${red[step]} vs ${ember[step]} hue gap ${gap.toFixed(1)}`);
    }
  }
});

test('error red passes AA as a fill and as text', () => {
  atLeast(WHITE, LR[9], 4.5, 'destructive button (white on crimson)');
  atLeast(LR[11], L.slate[1], 4.5, 'error text on Ivory');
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

// Warm Ivory page, white cards, and a neutral picture stage: no colour block behind products.
test('the page is Warm Ivory, cards are white, and the picture stage is neutral', () => {
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [pageRed, , pageBlue] = channels(L.slate[1]);
  assert.ok(pageRed > pageBlue, 'canvas leans warm');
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

test('Featured badge is a soft vermilion tag with vermilion ink', () => {
  const rule = ruleOf(storefrontCss(), '\\.market-product-featured');
  assert.match(rule, /background:\s*var\(--color-ember-surface\)/);
  assert.match(rule, /color:\s*var\(--color-ember-ink\)/);
});

// Vermilion is rationed: one conversion button, one active-category dot, rules. Not every control.
test('the conversion button is vermilion; default and outline buttons are not', () => {
  const button = readFileSync(new URL('../../src/components/ui/button.tsx', import.meta.url), 'utf8');
  assert.match(button, /cta:\s*"bg-cta text-cta-foreground hover:bg-cta-hover"/);
  assert.match(button, /buy:\s*"bg-cta text-cta-foreground hover:bg-cta-hover"/);
  assert.match(button, /default:\s*\n?\s*"bg-primary text-primary-foreground/);
  assert.match(button, /outline:\s*\n?\s*"border border-foreground bg-transparent text-foreground/);
  assert.doesNotMatch(button, /outline:[^\n]*bg-cta/);
});

test('the active category has a vermilion indicator and idle chips are Soft Stone', () => {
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
  assert.match(darkCss, /--band-bg:\s*#171717/);
  assert.match(darkCss, /--band-fg:\s*#F5F0E8/);
});

test('type tokens exist for display, section, title, body, label, price and button', () => {
  for (const t of ['--type-display', '--type-section', '--type-title', '--type-body', '--type-label', '--type-price', '--type-button']) {
    assert.match(darkCss, new RegExp(`${t}:`), t);
  }
  assert.match(darkCss, /--type-display:\s*clamp\(/);
});
