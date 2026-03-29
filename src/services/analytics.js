const { getDb } = require('../db/index.js');
const { NotFoundError } = require('../errors.js');
const { incrementClicks } = require('./url.js');

/**
 * Record a click event
 */
function recordClick(urlId, ipAddress, userAgent, referer) {
  const db = getDb();

  const stmt = db.prepare(`
    INSERT INTO clicks (url_id, timestamp, ip_address, user_agent, referer)
    VALUES (?, ?, ?, ?, ?)
  `);

  const timestamp = Math.floor(Date.now() / 1000);

  stmt.run(urlId, timestamp, ipAddress, userAgent, referer);

  // Increment the click counter on the URL
  incrementClicks(urlId);
}

/**
 * Get statistics for a URL
 */
function getStats(shortCode) {
  const db = getDb();

  // Get URL details
  const urlStmt = db.prepare(`
    SELECT id, clicks, created_at as createdAt
    FROM urls
    WHERE short_code = ? AND deleted_at IS NULL
  `);

  const url = urlStmt.get(shortCode);

  if (!url) {
    throw new NotFoundError(`Short code '${shortCode}' not found`);
  }

  // Get first and last click timestamps
  const timeStmt = db.prepare(`
    SELECT
      MIN(timestamp) as firstClick,
      MAX(timestamp) as lastClick
    FROM clicks
    WHERE url_id = ?
  `);

  const times = timeStmt.get(url.id) || { firstClick: null, lastClick: null };

  // Get referrer breakdown
  const referrerStmt = db.prepare(`
    SELECT
      COALESCE(NULLIF(referer, ''), 'direct') as referer,
      COUNT(*) as count
    FROM clicks
    WHERE url_id = ?
    GROUP BY referer
    ORDER BY count DESC
    LIMIT 10
  `);

  const referrers = referrerStmt.all(url.id);

  // Get click history (last 100)
  const historyStmt = db.prepare(`
    SELECT
      timestamp,
      ip_address as ipAddress,
      user_agent as userAgent,
      referer
    FROM clicks
    WHERE url_id = ?
    ORDER BY timestamp DESC
    LIMIT 100
  `);

  const history = historyStmt.all(url.id);

  return {
    shortCode,
    totalClicks: url.clicks,
    createdAt: new Date(url.createdAt * 1000).toISOString(),
    firstClick: times.firstClick ? new Date(times.firstClick * 1000).toISOString() : null,
    lastClick: times.lastClick ? new Date(times.lastClick * 1000).toISOString() : null,
    referrers: referrers.map(r => ({
      referer: r.referer,
      count: r.count
    })),
    recentClicks: history.length,
    clickHistory: history.map(h => ({
      timestamp: new Date(h.timestamp * 1000).toISOString(),
      ipAddress: h.ipAddress,
      userAgent: h.userAgent,
      referer: h.referer
    }))
  };
}

/**
 * Get click history with pagination
 */
function getClickHistory(shortCode, limit = 50, offset = 0) {
  const db = getDb();

  // Get URL ID
  const urlStmt = db.prepare('SELECT id FROM urls WHERE short_code = ? AND deleted_at IS NULL');
  const url = urlStmt.get(shortCode);

  if (!url) {
    throw new NotFoundError(`Short code '${shortCode}' not found`);
  }

  // Get paginated clicks
  const countStmt = db.prepare('SELECT COUNT(*) as total FROM clicks WHERE url_id = ?');
  const { total } = countStmt.get(url.id);

  const historyStmt = db.prepare(`
    SELECT
      timestamp,
      ip_address as ipAddress,
      user_agent as userAgent,
      referer
    FROM clicks
    WHERE url_id = ?
    ORDER BY timestamp DESC
    LIMIT ? OFFSET ?
  `);

  const clicks = historyStmt.all(url.id, limit, offset);

  return {
    total,
    limit,
    offset,
    clicks: clicks.map(h => ({
      timestamp: new Date(h.timestamp * 1000).toISOString(),
      ipAddress: h.ipAddress,
      userAgent: h.userAgent,
      referer: h.referer
    }))
  };
}

module.exports = {
  recordClick,
  getStats,
  getClickHistory
};
