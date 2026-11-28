import { Router } from 'express';
import { activateLicense } from '../services/license-service.js';

export const legacyLicenseRouter = Router();

// Compatibility endpoint for the existing Android client contract:
// { key, hwid, productType } -> { success, code, message, expiresAt }
legacyLicenseRouter.post('/login', async (req, res, next) => {
  try {
    const key = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    const hwid = typeof req.body?.hwid === 'string' ? req.body.hwid.trim() : '';
    const productType = typeof req.body?.productType === 'string'
      ? req.body.productType.trim()
      : '';

    if (!key || !hwid || !productType) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_PARAMETER',
        message: 'key, hwid, dan productType wajib diisi.',
        expiresAt: 0
      });
    }

    if (key.length > 128 || hwid.length > 256 || productType.length > 160) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_PARAMETER',
        message: 'Panjang salah satu parameter tidak valid.',
        expiresAt: 0
      });
    }

    const result = await activateLicense({
      licenseKey: key,
      deviceId: hwid,
      // The legacy client sends productType (commonly "apk").
      // Register the key in Turso using this exact application_id value.
      applicationId: productType
    });

    const expiryMillis = result.expiresAt ? Date.parse(result.expiresAt) : 0;
    return res.status(200).json({
      success: result.valid === true,
      code: result.code,
      message: result.message,
      expiresAt: Number.isFinite(expiryMillis) ? expiryMillis : 0
    });
  } catch (error) {
    next(error);
  }
});
