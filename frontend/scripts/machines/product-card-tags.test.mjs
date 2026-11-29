import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from '../load-ts.mjs';

const { showsFormatTags, fileFormat } = await loadTs('src/lib/marketplace.ts');

const digital = { id: 1, title: 'File', is_mode_2_active: true, digital_download_enabled: true };
const printed = { id: 2, title: 'Print', is_mode_3_active: true };
const custom = { id: 3, title: 'Custom print', is_mode_4_active: true };

test('a grid of downloads only has nothing to tell apart, so no Digital/Printed tags', () => {
  assert.equal(showsFormatTags([digital, digital]), false);
  assert.equal(showsFormatTags([]), false);
});

test('the tags return once any card on the grid can be printed', () => {
  assert.equal(showsFormatTags([digital, printed]), true);
  assert.equal(showsFormatTags([digital, custom]), true);
});

test('a grid filtered to one format does not repeat it on every card', () => {
  assert.equal(showsFormatTags([digital, printed], 'digital'), false);
  assert.equal(showsFormatTags([printed], 'physical'), false);
});

test('the file format comes from the latest upload, and is never guessed', () => {
  const versions = [{ is_latest: false, file_format: 'OBJ' }, { is_latest: true, file_format: '3MF' }];
  assert.equal(fileFormat({ ...digital, versions }), '3MF');
  assert.equal(fileFormat({ ...digital, versions: [{ is_latest: true, file_format: null }] }), undefined);
  assert.equal(fileFormat(digital), undefined);
});
