const express = require('express');
const { validateUrl, validateShortCode } = require('../validators.js');
const { createUrl, getUrl, listUrls, deleteUrl } = require('../services/url.js');
const { recordClick, getStats, getClickHistory } = require('../services/analytics.js');
const { NotFoundError, ValidationError, ConflictError } = require('../errors.js');

const router = express.Router();

// Error handler middleware
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Create short URL
router.post('/api/shorten', asyncHandler(async (req, res) => {
  const { url, code } = req.body;

  const validatedUrl = validateUrl(url);

  let shortCode = null;
  if (code) {
    shortCode = validateShortCode(code);
  }

  const result = await createUrl(validatedUrl, shortCode);

  res.status(201).json({
    short_code: result.shortCode,
    short_url: `${req.protocol}://${req.get('host')}/${result.shortCode}`,
    original_url: result.originalUrl,
    created_at: new Date(result.createdAt * 1000).toISOString()
  });
}));

// List all URLs
router.get('/api/urls', asyncHandler(async (req, res) => {
  const urls = await listUrls();

  res.json({
    urls: urls.map(u => ({
      short_code: u.shortCode,
      short_url: `${req.protocol}://${req.get('host')}/${u.shortCode}`,
      original_url: u.originalUrl,
      created_at: new Date(u.createdAt * 1000).toISOString(),
      clicks: u.clicks
    }))
  });
}));

// Get URL details
router.get('/api/urls/:code', asyncHandler(async (req, res) => {
  const url = await getUrl(req.params.code);

  res.json({
    short_code: url.shortCode,
    short_url: `${req.protocol}://${req.get('host')}/${url.shortCode}`,
    original_url: url.originalUrl,
    created_at: new Date(url.createdAt * 1000).toISOString(),
    clicks: url.clicks
  });
}));

// Delete URL
router.delete('/api/urls/:code', asyncHandler(async (req, res) => {
  await deleteUrl(req.params.code);

  res.json({ success: true });
}));

// Get statistics
router.get('/api/urls/:code/stats', asyncHandler(async (req, res) => {
  const stats = await getStats(req.params.code);

  res.json(stats);
}));

// Get click history with pagination
router.get('/api/urls/:code/history', asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit || '50', 10);
  const offset = parseInt(req.query.offset || '0', 10);

  const history = await getClickHistory(req.params.code, limit, offset);

  res.json(history);
}));

// Redirect endpoint (must be last)
router.get('/:code', asyncHandler(async (req, res) => {
  const url = await getUrl(req.params.code);

  // Record the click
  recordClick(url.id, req.ip, req.get('user-agent'), req.get('referer') || req.get('referrer'));

  // Redirect
  res.redirect(url.originalUrl);
}));

// Error handling
router.use((err, req, res, next) => {
  if (err instanceof NotFoundError) {
    return res.status(404).json({
      error: 'Not Found',
      message: err.message
    });
  }

  if (err instanceof ValidationError) {
    return res.status(400).json({
      error: 'Validation Error',
      message: err.message
    });
  }

  if (err instanceof ConflictError) {
    return res.status(409).json({
      error: 'Conflict',
      message: err.message
    });
  }

  // Log unexpected errors
  console.error(err);

  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  });
});

module.exports = router;
