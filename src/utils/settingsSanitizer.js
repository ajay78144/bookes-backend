'use strict';

/**
 * Settings sanitization helpers.
 *
 * GET /api/settings is public (the storefront needs the Razorpay keyId,
 * mode, currency and store name), but the stored settings object also holds
 * secrets (razorpay.keySecret, razorpay.webhookSecret, and potentially any
 * future password/token fields). These helpers make sure secrets never leave
 * the server in an API response, and that a masked/empty secret sent back by
 * the admin UI never overwrites the stored secret.
 */

// Matches key names that hold secret material at any nesting depth.
// Deliberately does NOT match "keyId" (public) or "keySecretMasked" handling
// is unnecessary here: anything containing "secret" is stripped, which also
// covers masked variants.
const SECRET_KEY_PATTERN =
  /(secret|password|passwd|pwd|token|api[-_]?key|private[-_]?key|credential|auth[-_]?key)/i;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Returns a deep copy of `settings` with every secret-looking field removed,
 * at any depth. Public fields (siteName, defaultCurrency, taxRate,
 * exchangeRates, razorpay.enabled/mode/keyId/currency/storeName, ...) are
 * preserved so the response shape stays backward compatible.
 */
function sanitizeSettingsForPublic(settings) {
  if (Array.isArray(settings)) {
    return settings.map(sanitizeSettingsForPublic);
  }
  if (!isPlainObject(settings)) {
    return settings;
  }
  const clean = {};
  for (const [key, value] of Object.entries(settings)) {
    if (SECRET_KEY_PATTERN.test(key)) continue;
    clean[key] = sanitizeSettingsForPublic(value);
  }
  return clean;
}

/**
 * True when a secret value coming from a client means "unchanged":
 * missing, empty/whitespace, or a mask such as "••••••••••••" / "********"
 * (the admin UI pre-fills secret inputs with bullet masks).
 */
function isMaskedOrEmptySecret(value) {
  if (value === undefined || value === null) return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.includes('•')) return true;
  if (/^[*.]+$/.test(trimmed)) return true;
  return false;
}

function stripMaskedSecrets(value) {
  if (Array.isArray(value)) return value.map(stripMaskedSecrets);
  if (!isPlainObject(value)) return value;
  const clean = {};
  for (const [key, val] of Object.entries(value)) {
    if (SECRET_KEY_PATTERN.test(key) && isMaskedOrEmptySecret(val)) continue;
    clean[key] = stripMaskedSecrets(val);
  }
  return clean;
}

/**
 * Prepares an admin settings update for storage:
 * - masked/empty secret fields are dropped so the stored secret survives;
 * - the nested `razorpay` object is merged with the currently stored one,
 *   because db.updateSettings() only shallow-merges top-level keys and a
 *   partial razorpay update would otherwise wipe keyId/keySecret.
 */
function prepareSettingsUpdate(updateData, currentSettings) {
  const prepared = stripMaskedSecrets(isPlainObject(updateData) ? updateData : {});
  const current = isPlainObject(currentSettings) ? currentSettings : {};

  if (isPlainObject(prepared.razorpay)) {
    prepared.razorpay = {
      ...(isPlainObject(current.razorpay) ? current.razorpay : {}),
      ...prepared.razorpay
    };
  }

  return prepared;
}

module.exports = {
  SECRET_KEY_PATTERN,
  sanitizeSettingsForPublic,
  isMaskedOrEmptySecret,
  prepareSettingsUpdate
};
