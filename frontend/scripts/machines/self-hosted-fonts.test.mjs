// Brand fonts are self-hosted. next/font/google fetches CSS from Google at
// build time, and CI once received font URLs with extra query parameters
// that Turbopack rejects ("next/font/google queries have exactly one entry").
// Local files make the build hermetic. Regenerate with scripts/fonts/build_fonts.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const appDir = new URL('../../src/app/', import.meta.url);
const layout = readFileSync(new URL('layout.tsx', appDir), 'utf8');
const srcRoot = new URL('../../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

test('no source file loads fonts from next/font/google', () => {
  const hits = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(tsx?|mjs|css)$/.test(name) && readFileSync(full, 'utf8').includes('next/font/google')) hits.push(full);
    }
  };
  walk(srcRoot);
  assert.deepEqual(hits, []);
});

test('layout loads the brand families and the rupee fallback with next/font/local', () => {
  assert.match(layout, /from "next\/font\/local"/);
  for (const v of ['--font-instrument-serif', '--font-hanken', '--font-rupee']) {
    assert.match(layout, new RegExp(`variable: "${v}"`), v);
  }
});

test('every font file the layout references exists and is woff2', () => {
  const paths = [...layout.matchAll(/path: "(\.\/fonts\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(paths.length, 4, `expected font paths in layout, found ${paths.length}`);
  for (const p of paths) {
    const file = new URL(p, appDir);
    assert.ok(existsSync(file), `missing ${p}`);
    assert.equal(readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', `${p} is not woff2`);
  }
});

test('the Open Font License ships with each family', () => {
  for (const f of ['OFL-InstrumentSerif.txt', 'OFL-HankenGrotesk.txt', 'OFL-Manrope.txt']) {
    assert.ok(existsSync(new URL(`fonts/${f}`, appDir)), f);
  }
});

// Instrument Serif is the editorial voice, Hanken Grotesk everything else. The roles are fixed in
// the theme so a heading never picks the wrong family by accident.
test('Instrument Serif is the editorial font and Hanken Grotesk the interface, display and data font', () => {
  const css = readFileSync(new URL('globals.css', appDir), 'utf8');
  assert.match(css, /--font-editorial:\s*var\(--font-instrument-serif\)/);
  for (const role of ['--font-display', '--font-sans', '--font-mono']) {
    assert.ok(css.includes(`${role}: var(--font-hanken), var(--font-rupee)`), role);
  }
});

test('the rupee sign is covered: neither new family has it, so a one-glyph Manrope subset backs every sans role', () => {
  // The build script subsets Manrope to U+20B9 only; the file is a few hundred bytes to a few KB.
  const script = readFileSync(new URL('../../scripts/fonts/build_fonts.py', import.meta.url), 'utf8');
  assert.match(script, /Manrope-rupee\.woff2.*U\+20B9/);
  const size = statSync(new URL('fonts/Manrope-rupee.woff2', appDir)).size;
  assert.ok(size > 0 && size < 4096, `rupee subset is ${size} bytes`);
  assert.match(script, /layout_features = \["\*"\]/);
});
