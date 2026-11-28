import 'dotenv/config';

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Environment variable ${name} wajib diisi.`);
  return value;
}

const hashSecret = required('LICENSE_HASH_SECRET');
if (hashSecret.length < 32) {
  throw new Error('LICENSE_HASH_SECRET harus minimal 32 karakter.');
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number.parseInt(process.env.PORT ?? '3000', 10),
  tursoDatabaseUrl: required('TURSO_DATABASE_URL'),
  tursoAuthToken: required('TURSO_AUTH_TOKEN'),
  licenseHashSecret: hashSecret,
  trustProxy: process.env.TRUST_PROXY === '0' ? false : 1
};
