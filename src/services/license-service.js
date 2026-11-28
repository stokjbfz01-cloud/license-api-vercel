import { db, initDb } from '../db.js';
import { config } from '../config.js';
import { hashLicenseKey } from '../utils/license-hash.js';

function failure(code, message) {
  return { valid: false, code, message };
}

export async function activateLicense({ licenseKey, deviceId, applicationId }) {
  await initDb();
  const keyHash = hashLicenseKey(licenseKey, config.licenseHashSecret);

  const lookup = await db.execute({
    sql: `SELECT id, application_id, status, bound_device_id, expires_at
          FROM licenses WHERE key_hash = ? LIMIT 1`,
    args: [keyHash]
  });
  const license = lookup.rows[0];

  if (!license) return failure('KEY_INVALID', 'License key tidak ditemukan.');
  if (license.status !== 'active') {
    return failure('KEY_REVOKED', 'License key sudah dinonaktifkan.');
  }
  if (license.application_id !== applicationId) {
    return failure('APPLICATION_MISMATCH', 'License key tidak berlaku untuk aplikasi ini.');
  }

  if (license.expires_at) {
    const expiry = Date.parse(String(license.expires_at));
    if (!Number.isFinite(expiry) || expiry <= Date.now()) {
      return failure('KEY_EXPIRED', 'Masa berlaku license key telah berakhir.');
    }
  }

  // Atomic conditional update: only the first device can bind an unbound key.
  const update = await db.execute({
    sql: `UPDATE licenses
          SET bound_device_id = COALESCE(bound_device_id, ?),
              last_seen_at = CURRENT_TIMESTAMP
          WHERE id = ?
            AND (bound_device_id IS NULL OR bound_device_id = ?)
            AND status = 'active'`,
    args: [deviceId, license.id, deviceId]
  });

  if (Number(update.rowsAffected) === 0) {
    const latest = await db.execute({
      sql: 'SELECT bound_device_id FROM licenses WHERE id = ? LIMIT 1',
      args: [license.id]
    });
    const currentDevice = latest.rows[0]?.bound_device_id;
    if (currentDevice !== deviceId) {
      return failure('DEVICE_MISMATCH', 'License key sudah terikat ke perangkat lain.');
    }
    return failure('LICENSE_UNAVAILABLE', 'Lisensi tidak dapat diaktifkan saat ini. Coba lagi.');
  }

  return {
    valid: true,
    code: 'LICENSE_VALID',
    message: 'Lisensi berhasil divalidasi.',
    expiresAt: license.expires_at ?? null
  };
}
