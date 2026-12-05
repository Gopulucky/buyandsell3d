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

test('layout loads the two brand families with next/font/local', () => {
  assert.match(layout, /from "next\/font\/local"/);
  for (const v of ['--font-playfair', '--font-manrope']) {
    assert.match(layout, new RegExp(`variable: "${v}"`), v);
  }
});

test('every font file the layout references exists and is woff2', () => {
  const paths = [...layout.matchAll(/path: "(\.\/fonts\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(paths.length, 2, `expected font paths in layout, found ${paths.length}`);
  for (const p of paths) {
    const file = new URL(p, appDir);
    assert.ok(existsSync(file), `missing ${p}`);
    assert.equal(readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', `${p} is not woff2`);
  }
});

test('the Open Font License ships with each family', () => {
  for (const f of ['OFL-PlayfairDisplay.txt', 'OFL-Manrope.txt']) {
    assert.ok(existsSync(new URL(`fonts/${f}`, appDir)), f);
  }
});

// Playfair Display is the editorial voice, Manrope everything else. The roles are fixed in the
// theme so a heading never picks the wrong family by accident.
test('Playfair is the editorial font and Manrope the interface, display and data font', () => {
  const css = readFileSync(new URL('globals.css', appDir), 'utf8');
  assert.match(css, /--font-editorial:\s*var\(--font-playfair\)/);
  for (const role of ['--font-display', '--font-sans', '--font-mono']) {
    assert.match(css, new RegExp(role + ':\\s*var\\(--font-manrope\\)'), role);
  }
});

test('Manrope ships tabular figures for prices; both fonts carry the rupee sign', () => {
  // The subset keeps the OpenType tnum feature and U+20B9 (latin-ext). The build script prints both.
  const script = readFileSync(new URL('../../scripts/fonts/build_fonts.py', import.meta.url), 'utf8');
  assert.match(script, /layout_features = \["\*"\]/);
  assert.match(script, /U\+20A0-20AB,U\+20AD-20C0/);
});
