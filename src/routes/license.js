import { Router } from 'express';
import { activateLicense } from '../services/license-service.js';

export const licenseRouter = Router();

licenseRouter.post('/activate', async (req, res, next) => {
  try {
    const licenseKey = typeof req.body?.licenseKey === 'string' ? req.body.licenseKey.trim() : '';
    const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId.trim() : '';
    const applicationId = typeof req.body?.applicationId === 'string' ? req.body.applicationId.trim() : '';

    if (!licenseKey || !deviceId || !applicationId) {
      return res.status(400).json({
        valid: false,
        code: 'MISSING_PARAMETER',
        message: 'licenseKey, deviceId, dan applicationId wajib diisi.'
      });
    }
    if (licenseKey.length > 128 || deviceId.length > 256 || applicationId.length > 160) {
      return res.status(400).json({
        valid: false,
        code: 'INVALID_PARAMETER',
        message: 'Panjang salah satu parameter tidak valid.'
      });
    }

    const result = await activateLicense({ licenseKey, deviceId, applicationId });
    return res.status(result.valid ? 200 : 403).json(result);
  } catch (error) {
    next(error);
  }
});
