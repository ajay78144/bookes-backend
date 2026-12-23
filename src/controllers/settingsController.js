const db = require('../db/jsonDb');
const {
  sanitizeSettingsForPublic,
  prepareSettingsUpdate
} = require('../utils/settingsSanitizer');

/**
 * GET /api/settings (public)
 * The storefront needs public fields such as razorpay.keyId/mode/currency,
 * but stored settings also contain secrets (razorpay.keySecret,
 * razorpay.webhookSecret). Secrets are stripped before responding; the
 * response shape is otherwise unchanged.
 */
const getSettings = async (req, res, next) => {
  try {
    const settings = db.getSettings();
    res.status(200).json({
      success: true,
      data: sanitizeSettingsForPublic(settings)
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/settings (admin only, enforced in settingsRoutes)
 * Masked/empty secret fields from the admin UI mean "unchanged" and must
 * not overwrite the stored secret. The response is sanitized too, so the
 * secret is never echoed back even to an authenticated admin.
 */
const updateSettings = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Settings update must be a JSON object.'
      });
    }

    const updateData = prepareSettingsUpdate(req.body, db.getSettings());

    ['taxRate', 'shippingFee', 'freeShippingAbove'].forEach(field => {
      if (updateData[field] !== undefined) {
        const num = Number(updateData[field]);
        if (Number.isFinite(num)) {
          updateData[field] = num;
        } else {
          delete updateData[field];
        }
      }
    });

    const updated = db.updateSettings(updateData);

    res.status(200).json({
      success: true,
      message: 'Global site settings updated successfully.',
      data: sanitizeSettingsForPublic(updated)
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSettings,
  updateSettings
};
