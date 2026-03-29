const { describe, it, expect, beforeEach, afterEach } = require('@jest/globals');
const { initDb, getDb, closeDb } = require('../src/db/index.js');

describe('Database', () => {
  const testDbPath = './data/test-shortener.db';

  beforeEach(() => {
    initDb(testDbPath);
  });

  afterEach(() => {
    closeDb();
    const { rmSync } = require('fs');
    try {
      rmSync(testDbPath);
    } catch (e) {
      // Ignore
    }
  });

  it('should initialize database and create tables', () => {
    const db = getDb();

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const tableNames = tables.map(t => t.name);

    expect(tableNames).toContain('urls');
    expect(tableNames).toContain('clicks');
  });

  it('should have indexes on urls table', () => {
    const db = getDb();

    const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='urls'").all();
    const indexNames = indexes.map(i => i.name);

    expect(indexNames).toContain('idx_short_code');
  });

  it('should insert and query URLs', () => {
    const db = getDb();

    const insert = db.prepare('INSERT INTO urls (short_code, original_url, created_at, clicks) VALUES (?, ?, ?, ?)');
    insert.run('test1', 'https://example.com', 1234567890, 0);

    const stmt = db.prepare('SELECT * FROM urls WHERE short_code = ?');
    const url = stmt.get('test1');

    expect(url).toBeDefined();
    expect(url.original_url).toBe('https://example.com');
  });

  it('should handle foreign key constraints', () => {
    const db = getDb();

    // Insert URL
    const insertUrl = db.prepare('INSERT INTO urls (short_code, original_url, created_at, clicks) VALUES (?, ?, ?, ?)');
    const result = insertUrl.run('test2', 'https://example.org', 1234567890, 0);
    const urlId = result.lastInsertRowid;

    // Insert click
    const insertClick = db.prepare('INSERT INTO clicks (url_id, timestamp, ip_address) VALUES (?, ?, ?)');
    insertClick.run(urlId, 1234567891, '127.0.0.1');

    const stmt = db.prepare('SELECT * FROM clicks WHERE url_id = ?');
    const click = stmt.get(urlId);

    expect(click).toBeDefined();
    expect(click.ip_address).toBe('127.0.0.1');
  });
});
