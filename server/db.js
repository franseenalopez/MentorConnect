import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const dbPath = path.join(__dirname, 'mentorconnect.db');
const schemaPath = path.join(__dirname, 'schema.sql');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export const TABLES = [
  'scheduled_meetings',
  'feedbacks',
  'goals',
  'meetings',
  'academic_records',
  'student_profiles',
  'mentor_profiles',
  'users',
];

export function initSchema() {
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);
  const cols = db.prepare('PRAGMA table_info(users)').all();
  if (!cols.some((c) => c.name === 'photo_url')) {
    db.exec("ALTER TABLE users ADD COLUMN photo_url TEXT NOT NULL DEFAULT '';");
  }
}

export function cleanDatabase() {
  db.exec('PRAGMA foreign_keys = OFF;');
  for (const table of TABLES) {
    db.exec(`DROP TABLE IF EXISTS ${table};`);
  }
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema();
  db.exec('VACUUM;');
  checkpointDatabase();
}

export function checkpointDatabase() {
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // Ignore if database is closing
  }
}

export function getDatabaseStats() {
  const stats = {};
  for (const table of [...TABLES].reverse()) {
    try {
      const row = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get();
      stats[table] = row.cnt;
    } catch {
      stats[table] = 0;
    }
  }
  return stats;
}

export function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}
