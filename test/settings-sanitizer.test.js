'use strict';

// Run: npm test   (node --test test/)
// Uses only fake secret values.

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  sanitizeSettingsForPublic,
  isMaskedOrEmptySecret,
  prepareSettingsUpdate
} = require('../src/utils/settingsSanitizer');

const storedSettings = {
  siteName: 'eBookley',
  siteTagline: 'Instant PDF E-Books',
  defaultCurrency: 'INR',
  taxRate: 5,
  shippingFee: 0,
  freeShippingAbove: 500,
  exchangeRates: { USD: 1, INR: 83.5 },
  razorpay: {
    enabled: true,
    mode: 'live',
    keyId: 'rzp_live_FAKEKEYID',
    keySecret: 'FAKE_KEY_SECRET_VALUE',
    webhookSecret: 'FAKE_WEBHOOK_SECRET_VALUE',
    currency: 'INR',
    storeName: 'eBookley E-Books',
    updatedAt: '2026-12-23T00:00:00.000Z'
  },
  smtp: { host: 'smtp.example.com', password: 'FAKE_SMTP_PASSWORD' },
  integrations: [{ name: 'x', apiKey: 'FAKE_API_KEY', token: 'FAKE_TOKEN' }]
};

test('public settings strip every secret, at any depth', () => {
  const pub = sanitizeSettingsForPublic(storedSettings);
  const json = JSON.stringify(pub);
  for (const fake of [
    'FAKE_KEY_SECRET_VALUE',
    'FAKE_WEBHOOK_SECRET_VALUE',
    'FAKE_SMTP_PASSWORD',
    'FAKE_API_KEY',
    'FAKE_TOKEN'
  ]) {
    assert.ok(!json.includes(fake), `leaked ${fake}`);
  }
  assert.equal(pub.razorpay.keySecret, undefined);
  assert.equal(pub.razorpay.webhookSecret, undefined);
  assert.equal(pub.smtp.password, undefined);
});

test('public settings keep fields the storefront needs', () => {
  const pub = sanitizeSettingsForPublic(storedSettings);
  assert.equal(pub.siteName, 'eBookley');
  assert.equal(pub.defaultCurrency, 'INR');
  assert.equal(pub.taxRate, 5);
  assert.deepEqual(pub.exchangeRates, { USD: 1, INR: 83.5 });
  assert.equal(pub.razorpay.enabled, true);
  assert.equal(pub.razorpay.mode, 'live');
  assert.equal(pub.razorpay.keyId, 'rzp_live_FAKEKEYID');
  assert.equal(pub.razorpay.currency, 'INR');
  assert.equal(pub.razorpay.storeName, 'eBookley E-Books');
});

test('sanitizing does not mutate stored settings', () => {
  sanitizeSettingsForPublic(storedSettings);
  assert.equal(storedSettings.razorpay.keySecret, 'FAKE_KEY_SECRET_VALUE');
});

test('masked or empty secrets mean "unchanged"', () => {
  for (const v of [undefined, null, '', '   ', '••••••••••••', 'abcd••••wxyz', '********']) {
    assert.equal(isMaskedOrEmptySecret(v), true, JSON.stringify(v));
  }
  assert.equal(isMaskedOrEmptySecret('a-real-new-secret'), false);
});

test('admin update with masked secret preserves stored secret', () => {
  const prepared = prepareSettingsUpdate(
    { razorpay: { mode: 'live', keySecret: '••••••••••••', webhookSecret: '' } },
    storedSettings
  );
  // db.updateSettings shallow-merges top level, so prepared.razorpay must be
  // the full merged object with the original secrets intact.
  assert.equal(prepared.razorpay.keySecret, 'FAKE_KEY_SECRET_VALUE');
  assert.equal(prepared.razorpay.webhookSecret, 'FAKE_WEBHOOK_SECRET_VALUE');
  assert.equal(prepared.razorpay.keyId, 'rzp_live_FAKEKEYID');
  assert.equal(prepared.razorpay.mode, 'live');
});

test('admin update with a real new secret replaces it', () => {
  const prepared = prepareSettingsUpdate(
    { razorpay: { keySecret: 'FAKE_NEW_SECRET' } },
    storedSettings
  );
  assert.equal(prepared.razorpay.keySecret, 'FAKE_NEW_SECRET');
  assert.equal(prepared.razorpay.webhookSecret, 'FAKE_WEBHOOK_SECRET_VALUE');
});

test('partial razorpay update does not wipe other razorpay fields', () => {
  const prepared = prepareSettingsUpdate({ razorpay: { mode: 'test' } }, storedSettings);
  assert.equal(prepared.razorpay.mode, 'test');
  assert.equal(prepared.razorpay.keyId, 'rzp_live_FAKEKEYID');
  assert.equal(prepared.razorpay.storeName, 'eBookley E-Books');
});

test('non-razorpay update passes through unchanged', () => {
  const prepared = prepareSettingsUpdate({ siteName: 'New Name', taxRate: '5' }, storedSettings);
  assert.deepEqual(prepared, { siteName: 'New Name', taxRate: '5' });
});
