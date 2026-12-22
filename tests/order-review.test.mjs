import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewEntry } from '../order-review.mjs';

test('accepts review statuses and trims notes', () => {
  assert.deepEqual(reviewEntry('reviewing', '  Check customer query  '), {
    status: 'reviewing', note: 'Check customer query'
  });
  assert.deepEqual(reviewEntry('resolved'), { status: 'resolved', note: '' });
});

test('rejects unknown statuses and oversized notes', () => {
  assert.throws(() => reviewEntry('paid'));
  assert.throws(() => reviewEntry('new', 'x'.repeat(1001)));
});
