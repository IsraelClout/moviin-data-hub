// Monetary amounts are stored as whole pesewas.
export function quoteBundle(pricePesewas, promotion, enteredCode = '') {
  if (!Number.isSafeInteger(pricePesewas) || pricePesewas < 1) {
    throw new Error('Bundle price is unavailable.');
  }
  const code = String(enteredCode).trim().toUpperCase();
  if (code && (!promotion?.active || code !== promotion.code)) {
    throw new Error('Promo code is not available.');
  }
  const percent = code ? Number(promotion.discount) : 0;
  if (!Number.isInteger(percent) || percent < 0 || percent > 90) {
    throw new Error('Promotion is unavailable.');
  }
  const total = Math.round(pricePesewas * (100 - percent) / 100);
  return {
    subtotalPesewas: pricePesewas,
    discountPesewas: pricePesewas - total,
    totalPesewas: total,
    promoCode: code
  };
}

export function normalizeRecipient(value) {
  let digits = String(value ?? '').replace(/[\s()+-]/g, '');
  if (/^233[0-9]{9}$/.test(digits)) digits = '0' + digits.slice(3);
  if (!/^0[0-9]{9}$/.test(digits)) throw new Error('Enter a valid Ghana phone number.');
  return digits;
}
