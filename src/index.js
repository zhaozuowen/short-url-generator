const express = require('express');
const router = require('./routes/index.js');
const config = require('./config.js');
const { initDb } = require('./db/index.js');

const app = express();

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Routes
app.use(router);

// Start server
initDb(config.dbPath);

app.listen(config.port, () => {
  console.log(`URL Shortener running on http://${config.host}:${config.port}`);
});
