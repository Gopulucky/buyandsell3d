import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from '../load-ts.mjs';

const { discoveryRow } = await loadTs('src/lib/product-discovery.ts');
const items = (...ids) => ids.map((id) => ({ id, title: `Model ${id}` }));
const base = { productId: 1, similar: [], byCreator: [], byCategory: [], creatorName: 'Asha', category: 'Tabletop' };
const ids = (row) => row.products.map((product) => product.id);

test('similar designs come first when the shop can find them', () => {
  const row = discoveryRow({ ...base, similar: items(2, 3), byCreator: items(4) });
  assert.equal(row.title, 'Similar designs');
  assert.deepEqual(ids(row), [2, 3]);
});

test('otherwise the creator\'s other designs, then the same category', () => {
  const mine = discoveryRow({ ...base, byCreator: items(1, 4, 5, 6, 7, 8) });
  assert.equal(mine.title, 'More from Asha');
  assert.deepEqual(ids(mine), [4, 5, 6, 7], 'never the product itself, four at most');
  const kind = discoveryRow({ ...base, byCreator: items(1), byCategory: items(1, 9) });
  assert.equal(kind.title, 'More Tabletop designs');
  assert.deepEqual(ids(kind), [9]);
});

test('with nothing else to show there is no row', () => {
  assert.equal(discoveryRow({ ...base, byCreator: items(1), byCategory: items(1) }), null);
});
