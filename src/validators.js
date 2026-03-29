const { ValidationError } = require('./errors.js');

/**
 * Canonicalize URL to prevent duplicates
 * - Add protocol if missing
 * - Lowercase hostname
 * - Remove trailing slash
 * - Remove default ports
 */
function canonicalizeUrl(url) {
  // Add protocol if missing
  if (!url.match(/^https?:\/\//i)) {
    url = 'https://' + url;
  }

  try {
    const urlObj = new URL(url);

    // Lowercase hostname
    const hostname = urlObj.hostname.toLowerCase();

    // Remove trailing slash from pathname
    // For root path "/", make it empty to avoid trailing slash in final URL
    let pathname = urlObj.pathname;
    if (pathname === '/') {
      pathname = '';
    } else if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }

    // Remove default ports
    let port = '';
    if (urlObj.protocol === 'http:' && urlObj.port && urlObj.port !== '80') {
      port = ':' + urlObj.port;
    }
    if (urlObj.protocol === 'https:' && urlObj.port && urlObj.port !== '443') {
      port = ':' + urlObj.port;
    }

    // Manually build URL to avoid automatic "/" addition by URL.toString()
    let result = `${urlObj.protocol}//${hostname}${port}${pathname}`;
    if (urlObj.search) {
      result += urlObj.search;
    }
    if (urlObj.hash) {
      result += urlObj.hash;
    }

    return result;
  } catch (e) {
    throw new ValidationError(`Invalid URL: ${url}`);
  }
}

/**
 * Validate URL format
 */
function validateUrl(url) {
  if (!url || typeof url !== 'string') {
    throw new ValidationError('URL is required');
  }

  if (url.length > 2048) {
    throw new ValidationError('URL must be less than 2048 characters');
  }

  // canonicalizeUrl will add protocol if missing
  return canonicalizeUrl(url);
}

/**
 * Validate short code format
 */
function validateShortCode(code) {
  if (!code || typeof code !== 'string') {
    throw new ValidationError('Short code is required');
  }

  const trimmed = code.trim();

  if (trimmed.length < 3) {
    throw new ValidationError('Short code must be at least 3 characters');
  }

  if (trimmed.length > 50) {
    throw new ValidationError('Short code must be less than 50 characters');
  }

  // Check for valid characters
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    throw new ValidationError('Short code can only contain letters, numbers, hyphens, and underscores');
  }

  // Cannot start or end with hyphen or underscore
  if (/^[-_]|[-_]$/.test(trimmed)) {
    throw new ValidationError('Short code cannot start or end with hyphen or underscore');
  }

  return trimmed;
}

module.exports = {
  canonicalizeUrl,
  validateUrl,
  validateShortCode
};
