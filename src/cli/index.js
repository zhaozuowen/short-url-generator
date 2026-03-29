#!/usr/bin/env node
const { createUrl, listUrls, getUrl, deleteUrl } = require('../services/url.js');
const { getStats } = require('../services/analytics.js');
const { validateUrl, validateShortCode } = require('../validators.js');
const { initDb, closeDb } = require('../db/index.js');
const config = require('../config.js');

/**
 * CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command) {
    console.log('URL Shortener CLI');
    console.log('');
    console.log('Usage: url-shortener <command> [options]');
    console.log('');
    console.log('Commands:');
    console.log('  create <url> [--code <code>]  Create a short link');
    console.log('  list                          List all short links');
    console.log('  info <code>                   Show short link details');
    console.log('  stats <code>                  Show click statistics');
    console.log('  delete <code>                 Delete a short link');
    console.log('  serve [port]                   Start web server');
    process.exit(0);
  }

  try {
    // Initialize database
    initDb(config.dbPath);

    switch (command) {
      case 'create': {
        const url = args[1];
        const codeIndex = args.indexOf('--code');
        const code = codeIndex !== -1 ? args[codeIndex + 1] : null;

        if (!url) {
          console.error('Error: URL is required');
          console.log('Usage: url-shortener create <url> [--code <code>]');
          process.exit(1);
        }

        const validatedUrl = validateUrl(url);
        let validatedCode = null;
        if (code) {
          validatedCode = validateShortCode(code);
        }

        const result = await createUrl(validatedUrl, validatedCode);

        console.log(`✓ Created: http://${config.host}:${config.port}/${result.shortCode}`);
        console.log(`  Original: ${result.originalUrl}`);
        break;
      }

      case 'list': {
        const urls = await listUrls();

        if (urls.length === 0) {
          console.log('No short links yet.');
          break;
        }

        console.log('SHORT       ORIGINAL URL                    CLICKS  CREATED');
        console.log('-------     ------------                    ------  -------');

        urls.forEach(u => {
          const short = u.shortCode.padEnd(11);
          const original = (u.originalUrl.length > 26
            ? u.originalUrl.substring(0, 23) + '...'
            : u.originalUrl).padEnd(26);
          const clicks = String(u.clicks).padStart(6);
          const created = timeAgo(u.createdAt);
          console.log(`${short} ${original} ${clicks}  ${created}`);
        });
        break;
      }

      case 'info': {
        const code = args[1];

        if (!code) {
          console.error('Error: Short code is required');
          console.log('Usage: url-shortener info <code>');
          process.exit(1);
        }

        const url = await getUrl(code);

        console.log(`Short Code: ${url.shortCode}`);
        console.log(`Short URL: http://${config.host}:${config.port}/${url.shortCode}`);
        console.log(`Original URL: ${url.originalUrl}`);
        console.log(`Created: ${new Date(url.createdAt * 1000).toLocaleString()}`);
        console.log(`Clicks: ${url.clicks}`);
        break;
      }

      case 'stats': {
        const code = args[1];

        if (!code) {
          console.error('Error: Short code is required');
          console.log('Usage: url-shortener stats <code>');
          process.exit(1);
        }

        const stats = await getStats(code);

        console.log(`Total clicks: ${stats.totalClicks}`);
        if (stats.firstClick) {
          console.log(`First click: ${new Date(stats.firstClick).toLocaleString()}`);
        }
        if (stats.lastClick) {
          console.log(`Last click: ${new Date(stats.lastClick).toLocaleString()}`);
        }

        if (stats.referrers.length > 0) {
          const total = stats.referrers.reduce((sum, r) => sum + r.count, 0);
          console.log('\nTop referrers:');
          stats.referrers.slice(0, 5).forEach(r => {
            const pct = ((r.count / total) * 100).toFixed(0);
            console.log(`  ${r.referer.padEnd(20)} ${pct}%`);
          });
        }
        break;
      }

      case 'delete': {
        const code = args[1];

        if (!code) {
          console.error('Error: Short code is required');
          console.log('Usage: url-shortener delete <code>');
          process.exit(1);
        }

        await deleteUrl(code);
        console.log(`✓ Deleted: ${code}`);
        break;
      }

      case 'serve': {
        // Import express and start server
        const expressMod = require('express');
        const routerMod = require('../routes/index.js');

        const app = expressMod();
        const port = parseInt(args[1] || String(config.port), 10);

        app.use(expressMod.json());
        app.use(expressMod.static('public'));
        app.use(routerMod);

        app.listen(port, () => {
          console.log(`URL Shortener running on http://${config.host}:${port}`);
        });
        break;
      }

      default:
        console.error(`Unknown command: ${command}`);
        console.log('Run "url-shortener" for usage');
        process.exit(1);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  } finally {
    // Close database for non-serve commands
    if (command !== 'serve') {
      closeDb();
    }
  }
}

/**
 * Format timestamp as "X time ago"
 */
function timeAgo(timestamp) {
  const seconds = Math.floor((Date.now() / 1000) - timestamp);

  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60
  };

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return `${interval}${unit.charAt(0)} ago`;
    }
  }

  return 'just now';
}

main();
