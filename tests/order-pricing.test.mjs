import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteBundle, normalizeRecipient } from '../order-pricing.mjs';

test('quotes an undiscounted bundle in pesewas', () => {
  assert.deepEqual(quoteBundle(2300, null), {
    subtotalPesewas: 2300, discountPesewas: 0, totalPesewas: 2300, promoCode: ''
  });
});

test('applies an active promotion and records the breakdown', () => {
  assert.deepEqual(quoteBundle(2300, { code: 'MOVIIN5', discount: 5, active: 1 }, ' moviin5 '), {
    subtotalPesewas: 2300, discountPesewas: 115, totalPesewas: 2185, promoCode: 'MOVIIN5'
  });
});

test('rounds the final amount to a whole pesewa', () => {
  assert.equal(quoteBundle(451, { code: 'OFFER', discount: 5, active: true }, 'OFFER').totalPesewas, 428);
});

test('rejects unavailable promotions and invalid prices', () => {
  assert.throws(() => quoteBundle(500, { code: 'OFFER', discount: 5, active: false }, 'OFFER'));
  assert.throws(() => quoteBundle(500, { code: 'OFFER', discount: 5, active: true }, 'OTHER'));
  assert.throws(() => quoteBundle(-1, null));
  assert.throws(() => quoteBundle(4.5, null));
});

test('accepts local and international Ghana numbers', () => {
  assert.equal(normalizeRecipient('024 123 4567'), '0241234567');
  assert.equal(normalizeRecipient('+233 24 123 4567'), '0241234567');
  assert.throws(() => normalizeRecipient('123'));
});
