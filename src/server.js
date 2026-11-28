import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { db, initDb } from './db.js';
import { licenseRouter } from './routes/license.js';
import { legacyLicenseRouter } from './routes/legacy-license.js';

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', config.trustProxy);

app.use(helmet());
app.use(express.json({ limit: '8kb', strict: true }));

app.get('/health', async (_req, res) => {
  try {
    await initDb();
    await db.execute('SELECT 1');
    return res.status(200).json({ status: 'ok', database: 'connected' });
  } catch {
    return res.status(503).json({ status: 'degraded', database: 'unavailable' });
  }
});

const limiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    valid: false,
    code: 'RATE_LIMITED',
    message: 'Terlalu banyak percobaan. Silakan coba kembali nanti.'
  }
});

app.use('/api/v1/license', limiter, licenseRouter);
// Backward-compatible endpoint for the app's existing key/hwid/productType payload.
app.use('/api/license', limiter, legacyLicenseRouter);

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({
      valid: false,
      code: 'INVALID_JSON',
      message: 'Body request harus berupa JSON yang valid.'
    });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({
      valid: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Ukuran request terlalu besar.'
    });
  }
  console.error('License API error:', error);
  return res.status(500).json({
    valid: false,
    code: 'SERVER_ERROR',
    message: 'Terjadi kesalahan pada server lisensi.'
  });
});

// Vercel detects this default export as the Express entry point.
export default app;

// Run a local HTTP listener only outside Vercel.
if (!process.env.VERCEL) {
  app.listen(config.port, () => {
    console.log(`License API listening on http://localhost:${config.port}`);
  });
}
