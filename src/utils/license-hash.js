import { createHmac, randomBytes } from 'node:crypto';

export function hashLicenseKey(key, secret) {
  return createHmac('sha256', secret).update(key, 'utf8').digest('hex');
}

export function generateLicenseKey() {
  return `LIC-${randomBytes(24).toString('base64url').toUpperCase()}`;
}
