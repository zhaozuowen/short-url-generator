const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || 'localhost',
  dbPath: process.env.DB_PATH || path.join(__dirname, '../data/shortener.db'),
  logLevel: process.env.LOG_LEVEL || 'info',
  enableAnalytics: process.env.ENABLE_ANALYTICS !== 'false',
  requireAuth: process.env.REQUIRE_AUTH === 'true'
};

module.exports = config;
