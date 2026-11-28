import { Router } from 'express';
import { activateLicense } from '../services/license-service.js';

export const licenseRouter = Router();

// POST /api/v1/license/activate
// Body: { licenseKey, deviceId, applicationId }
licenseRouter.post('/activate', async (req, res, next) => {
  try {
    const licenseKey = typeof req.body?.licenseKey === 'string'
      ? req.body.licenseKey.trim()
      : '';
    const deviceId = typeof req.body?.deviceId === 'string'
      ? req.body.deviceId.trim()
      : '';
    const applicationId = typeof req.body?.applicationId === 'string'
      ? req.body.applicationId.trim()
      : '';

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

    const result = await activateLicense({
      licenseKey,
      deviceId,
      applicationId
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});
import { Router } from 'express';
import { activateLicense } from '../services/license-service.js';

export const licenseRouter = Router();

// POST /api/v1/license/activate
// Body: { licenseKey, deviceId, applicationId }
licenseRouter.post('/activate', async (req, res, next) => {
  try {
    const licenseKey = typeof req.body?.licenseKey === 'string'
      ? req.body.licenseKey.trim()
      : '';
    const deviceId = typeof req.body?.deviceId === 'string'
      ? req.body.deviceId.trim()
      : '';
    const applicationId = typeof req.body?.applicationId === 'string'
      ? req.body.applicationId.trim()
      : '';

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

    const result = await activateLicense({
      licenseKey,
      deviceId,
      applicationId
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});
