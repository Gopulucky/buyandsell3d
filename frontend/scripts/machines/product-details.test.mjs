import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from '../load-ts.mjs';

const { includedRows, printRows, quickSpecs, printabilityNote, licenceSummary } = await loadTs('src/lib/product-details.ts');
const rows = (list) => Object.fromEntries(list.map((row) => [row.label, row.value]));

const version = { is_latest: true, file_format: 'STL', file_size: 1_258_291, printability_report: { status: 'pass', volume_mm3: 357300, dimensions: { x: 44, y: 35.4, z: 9 } } };

test('what the buyer gets lists only facts the listing has', () => {
  assert.deepEqual(rows(includedRows({ versions: [version], license_type: 'Personal Use' }, ['digital'])), {
    'You download': '1 × STL file (1.2 MB)', 'Size': '44 × 35 × 9 mm', 'Volume': '357.3 cm³', 'Printability check': 'Passed',
    'Licence': 'Personal Use', 'Delivery': 'Download after payment',
  });
  assert.deepEqual(includedRows({ versions: [] }, []), []);
});

test('delivery follows the formats on sale, and a failed check is not dressed up', () => {
  assert.equal(rows(includedRows({}, ['physical'])).Delivery, 'Printed and shipped');
  assert.equal(rows(includedRows({}, ['digital', 'physical'])).Delivery, 'Download after payment, or printed and shipped');
  const warned = { versions: [{ ...version, file_size: 900, printability_report: { status: 'warning' } }] };
  assert.deepEqual(rows(includedRows(warned, [])), { 'File': 'STL, 1 KB', 'Printability check': 'Passed with warnings' });
});

test('print settings come only from what was saved, in either stored shape', () => {
  assert.deepEqual(rows(printRows({ recommended_materials: ['PLA', 'PETG'], layer_height: 0.2, supports_required: false, infill_percentage: 15, raft_brim_required: true })), {
    'Material': 'PLA, PETG', 'Layer height': '0.2 mm', 'Supports': 'Not required', 'Infill': '15%', 'Raft or brim': 'Needed',
  });
  assert.deepEqual(rows(printRows({ layer_height: '0.2mm', infill: '15%', supports: 'none' })), { 'Layer height': '0.2 mm', 'Supports': 'Not required', 'Infill': '15%' });
  assert.deepEqual(rows(printRows({ supports: 'touching the bed only' })), { 'Supports': 'Touching the bed only' });
  for (const nothing of [undefined, null, {}, { layer_height: 0, recommended_materials: [] }]) assert.deepEqual(printRows(nothing), []);
});

test('the quick facts beside the price are only what the listing has', () => {
  const settings = { supports: 'none' };
  assert.deepEqual(quickSpecs({ versions: [version], print_settings: settings }).map((spec) => spec.label),
    ['STL · 1.2 MB', '44 × 35 × 9 mm', 'No supports', 'Printability: Passed']);
  assert.deepEqual(quickSpecs({ versions: [version], print_settings: { supports_required: true } }).map((spec) => spec.label)[2], 'Needs supports');
  // No saved print setting, no supports claim: a passed check does not mean "no supports".
  assert.deepEqual(quickSpecs({ versions: [version], print_settings: {} }).map((spec) => spec.label),
    ['STL · 1.2 MB', '44 × 35 × 9 mm', 'Printability: Passed']);
  assert.deepEqual(quickSpecs({}), []);
});

test('the printability result says what was checked, and lists any warnings', () => {
  const passed = printabilityNote({ versions: [version] });
  assert.match(passed.summary, /watertight/);
  assert.match(passed.summary, /not a test print/);
  assert.deepEqual(passed.issues, []);
  const warned = { versions: [{ ...version, printability_report: { status: 'warning', issues: ['Walls may be too thin.'] } }] };
  assert.deepEqual(printabilityNote(warned).issues, ['Walls may be too thin.']);
  for (const status of ['fail', 'pending', 'needs-manual-review', undefined]) {
    assert.equal(printabilityNote({ versions: [{ is_latest: true, printability_report: { status } }] }), null, String(status));
  }
});

test('the plain-words licence is given only for licences the terms describe', () => {
  for (const name of ['Personal Use', 'standard']) {
    const summary = licenceSummary(name);
    assert.match(summary.allowed, /your own use/);
    assert.match(summary.notAllowed, /resell|reselling/i);
  }
  for (const name of ['Commercial', 'CC BY 4.0', '', undefined, null]) assert.equal(licenceSummary(name), null, String(name));
});
