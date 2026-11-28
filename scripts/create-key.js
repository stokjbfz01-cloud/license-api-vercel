import 'dotenv/config';
import { config } from '../src/config.js';
import { db, initDb } from '../src/db.js';
import { generateLicenseKey, hashLicenseKey } from '../src/utils/license-hash.js';

const args = process.argv.slice(2);
const applicationId = args.shift();

let customKey = '';
let expiresAtArg = '';
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--key') {
    customKey = args[++i] ?? '';
  } else if (arg.startsWith('--key=')) {
    customKey = arg.slice('--key='.length);
  } else if (arg === '--expires-at') {
    expiresAtArg = args[++i] ?? '';
  } else if (arg.startsWith('--expires-at=')) {
    expiresAtArg = arg.slice('--expires-at='.length);
  } else {
    console.error(`Argumen tidak dikenal: ${arg}`);
    process.exit(1);
  }
}

if (!applicationId || applicationId.length > 160) {
  console.error('Penggunaan: npm run create-key -- <applicationId> [--key <custom-key>] [--expires-at <ISO-8601>]');
  console.error('Contoh custom: npm run create-key -- apk --key "HiFin-Mods-Crack"');
  process.exit(1);
}

if (customKey && (customKey.length < 8 || customKey.length > 128)) {
  console.error('Custom key harus memiliki panjang 8–128 karakter.');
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

const key = customKey || generateLicenseKey();
const keyHash = hashLicenseKey(key, config.licenseHashSecret);

try {
  await initDb();
  await db.execute({
    sql: `INSERT INTO licenses (key_hash, application_id, expires_at)
          VALUES (?, ?, ?)`,
    args: [keyHash, applicationId, expiresAt]
  });
  console.log('\nLicense key berhasil didaftarkan.');
  console.log('Salin key ini dan simpan dengan aman:');
  console.log(key);
  console.log(`Application ID / productType: ${applicationId}`);
  console.log(`Expires at: ${expiresAt ?? 'never'}`);
  if (customKey) {
    console.warn('\nPERINGATAN: key custom yang ditanam di APK dapat diekstrak dan digunakan ulang.');
    console.warn('Desain saat ini juga mengikat key ke perangkat pertama yang berhasil aktivasi.');
  }
} catch (error) {
  if (String(error?.message ?? '').toLowerCase().includes('unique')) {
    console.error('Key tersebut sudah terdaftar. Gunakan key lain atau periksa database.');
  } else {
    console.error('Gagal membuat license key:', error.message);
  }
  process.exitCode = 1;
} finally {
  await db.close();
}
