import { createClient } from '@libsql/client';
import { config } from './config.js';

export const db = createClient({
  url: config.tursoDatabaseUrl,
  authToken: config.tursoAuthToken
});

let initialization;

export function initDb() {
  if (!initialization) {
    initialization = db.execute(`
      CREATE TABLE IF NOT EXISTS licenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key_hash TEXT NOT NULL UNIQUE,
        application_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active'
          CHECK (status IN ('active', 'revoked')),
        bound_device_id TEXT,
        expires_at TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_seen_at TEXT
      )
    `).then(() => db.execute(`
      CREATE INDEX IF NOT EXISTS idx_licenses_app_status
      ON licenses(application_id, status)
    `)).catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}
