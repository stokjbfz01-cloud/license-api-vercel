import 'dotenv/config';
import { config } from '../src/config.js';
import { db, initDb } from '../src/db.js';
import { generateLicenseKey, hashLicenseKey } from '../src/utils/license-hash.js';

const [applicationId, expiresAtArg = ''] = process.argv.slice(2);
if (!applicationId || applicationId.length > 160) {
  console.error('Penggunaan: npm run create-key -- <applicationId> [expiresAt-ISO]');
  console.error('Contoh: npm run create-key -- com.example.myapp 2027-12-31T23:59:59.000Z');
  process.exit(1);
}

let expiresAt = null;
if (expiresAtArg) {
  const time = Date.parse(expiresAtArg);
  if (!Number.isFinite(time)) {
    console.error('Tanggal harus berupa ISO-8601 yang valid.');
    process.exit(1);
  }
  expiresAt = new Date(time).toISOString();
}

const key = generateLicenseKey();
const keyHash = hashLicenseKey(key, config.licenseHashSecret);

try {
  await initDb();
  await db.execute({
    sql: `INSERT INTO licenses (key_hash, application_id, expires_at)
          VALUES (?, ?, ?)`,
    args: [keyHash, applicationId, expiresAt]
  });
  console.log('\nLicense key dibuat. Salin sekarang; key asli tidak disimpan di database:');
  console.log(key);
  console.log(`Application ID: ${applicationId}`);
  console.log(`Expires at: ${expiresAt ?? 'never'}`);
} catch (error) {
  console.error('Gagal membuat license key:', error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
