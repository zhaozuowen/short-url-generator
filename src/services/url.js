const { getDb } = require('../db/index.js');
const { ConflictError, NotFoundError } = require('../errors.js');

/**
 * Base62 encoding for URL-safe short codes
 */
const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encodeBase62(num) {
  if (num === 0) return '0';
  let encoded = '';
  while (num > 0) {
    encoded = BASE62[num % 62] + encoded;
    num = Math.floor(num / 62);
  }
  return encoded;
}

/**
 * Create a new short URL
 * Uses auto-increment ID to generate collision-free short code
 */
function createUrl(originalUrl, customCode = null) {
  const db = getDb();

  // Start transaction
  const insert = db.prepare(`
    INSERT INTO urls (short_code, original_url, created_at, clicks)
    VALUES (?, ?, ?, 0)
  `);

  const now = Math.floor(Date.now() / 1000);

  if (customCode) {
    // Use custom code
    try {
      const result = insert.run(customCode, originalUrl, now);
      const id = result.lastInsertRowid;
      return getUrlById(id);
    } catch (e) {
      if (e.message.includes('UNIQUE')) {
        throw new ConflictError(`Short code '${customCode}' already exists`);
      }
      throw e;
    }
  } else {
    // Auto-generate code from auto-increment ID
    // First insert with NULL code to get the ID
    const result = insert.run(null, originalUrl, now);
    const id = result.lastInsertRowid;

    // Generate short code from ID
    const shortCode = encodeBase62(Number(id));

    // Update the row with the generated code
    const update = db.prepare('UPDATE urls SET short_code = ? WHERE id = ?');
    update.run(shortCode, id);

    return getUrlById(id);
  }
}

/**
 * Get URL by short code
 */
function getUrl(shortCode) {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT id, short_code as shortCode, original_url as originalUrl,
           created_at as createdAt, clicks
    FROM urls
    WHERE short_code = ? AND deleted_at IS NULL
  `);

  const url = stmt.get(shortCode);

  if (!url) {
    throw new NotFoundError(`Short code '${shortCode}' not found`);
  }

  return url;
}

/**
 * Get URL by ID
 */
function getUrlById(id) {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT id, short_code as shortCode, original_url as originalUrl,
           created_at as createdAt, clicks
    FROM urls
    WHERE id = ?
  `);

  const url = stmt.get(id);

  if (!url) {
    throw new NotFoundError(`URL ID ${id} not found`);
  }

  return url;
}

/**
 * List all URLs (excluding deleted)
 */
function listUrls() {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT id, short_code as shortCode, original_url as originalUrl,
           created_at as createdAt, clicks
    FROM urls
    WHERE deleted_at IS NULL
    ORDER BY created_at DESC
  `);

  return stmt.all();
}

/**
 * Soft delete a URL (preserves analytics)
 */
function deleteUrl(shortCode) {
  const db = getDb();
  const stmt = db.prepare('UPDATE urls SET deleted_at = ? WHERE short_code = ?');
  const now = Math.floor(Date.now() / 1000);

  const result = stmt.run(now, shortCode);

  if (result.changes === 0) {
    throw new NotFoundError(`Short code '${shortCode}' not found`);
  }

  return true;
}

/**
 * Increment click count for a URL
 */
function incrementClicks(urlId) {
  const db = getDb();
  const stmt = db.prepare('UPDATE urls SET clicks = clicks + 1 WHERE id = ?');
  stmt.run(urlId);
}

module.exports = {
  createUrl,
  getUrl,
  listUrls,
  deleteUrl,
  incrementClicks
};
