const Database = require('better-sqlite3');
const path = require('path');
const { mkdirSync } = require('fs');

let db = null;

/**
 * Initialize database connection and create tables
 */
function initDb(dbPath) {
  if (db) {
    return db;
  }

  // Ensure data directory exists
  const dataDir = path.dirname(dbPath);
  try {
    mkdirSync(dataDir, { recursive: true });
  } catch (e) {
    // Ignore if directory already exists
  }

  db = new Database(dbPath);

  // Enable WAL mode for concurrent reads
  db.pragma('journal_mode = WAL');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS urls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      short_code TEXT UNIQUE,
      original_url TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      clicks INTEGER DEFAULT 0,
      deleted_at INTEGER DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS clicks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url_id INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      referer TEXT,
      FOREIGN KEY (url_id) REFERENCES urls(id)
    );

    CREATE INDEX IF NOT EXISTS idx_short_code ON urls(short_code);
    CREATE INDEX IF NOT EXISTS idx_url_id ON clicks(url_id);
    CREATE INDEX IF NOT EXISTS idx_timestamp ON clicks(timestamp);
    CREATE INDEX IF NOT EXISTS idx_deleted_at ON urls(deleted_at);
  `);

  return db;
}

/**
 * Get database instance
 */
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return db;
}

/**
 * Close database connection
 */
function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  initDb,
  getDb,
  closeDb
};
