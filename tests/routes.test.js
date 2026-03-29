const { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } = require('@jest/globals');
const request = require('supertest');
const express = require('express');
const { initDb, closeDb } = require('../src/db/index');
const { rmSync, existsSync, unlinkSync } = require('fs');
const path = require('path');

const testDbPath = './data/test-routes.db';

describe('HTTP API Routes', () => {
  let app;

  beforeAll(() => {
    // Clean up any existing test database
    if (existsSync(testDbPath)) {
      unlinkSync(testDbPath);
    }
  });

  afterAll(() => {
    closeDb();
    try {
      rmSync(testDbPath);
    } catch (e) {
      // Ignore
    }
  });

  beforeEach(() => {
    // Create fresh app and database for each test
    app = express();
    app.use(express.json());
    initDb(testDbPath);
    const router = require('../src/routes/index');
    app.use(router);
  });

  afterEach(() => {
    // Close database connection
    closeDb();
    // Delete test database
    try {
      unlinkSync(testDbPath);
    } catch (e) {
      // Ignore
    }
  });

  describe('POST /api/shorten', () => {
    it('should create short link', async () => {
      const response = await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/test' })
        .expect(201);

      expect(response.body).toHaveProperty('short_code');
      expect(response.body).toHaveProperty('short_url');
      expect(response.body).toHaveProperty('original_url', 'https://example.com/test');
    });

    it('should create short link with custom code', async () => {
      const response = await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/custom', code: 'mycode' })
        .expect(201);

      expect(response.body.short_code).toBe('mycode');
    });

    it('should reject invalid URL', async () => {
      const response = await request(app)
        .post('/api/shorten')
        .send({ url: 'not a url' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should reject duplicate code', async () => {
      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/one', code: 'taken' })
        .expect(201);

      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/two', code: 'taken' })
        .expect(409);
    });
  });

  describe('GET /api/urls', () => {
    it('should return empty array initially', async () => {
      const response = await request(app)
        .get('/api/urls')
        .expect(200);

      expect(response.body.urls).toEqual([]);
    });

    it('should return all URLs', async () => {
      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/one' });

      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/two' });

      const response = await request(app)
        .get('/api/urls')
        .expect(200);

      expect(response.body.urls).toHaveLength(2);
    });
  });

  describe('GET /api/urls/:code', () => {
    it('should return URL details', async () => {
      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/test', code: 'details' });

      const response = await request(app)
        .get('/api/urls/details')
        .expect(200);

      expect(response.body.short_code).toBe('details');
      expect(response.body.original_url).toBe('https://example.com/test');
    });

    it('should return 404 for non-existent code', async () => {
      await request(app)
        .get('/api/urls/nonexistent')
        .expect(404);
    });
  });

  describe('DELETE /api/urls/:code', () => {
    it('should delete URL', async () => {
      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/test', code: 'delme' });

      await request(app)
        .delete('/api/urls/delme')
        .expect(200)
        .expect({ success: true });
    });

    it('should return 404 for non-existent code', async () => {
      await request(app)
        .delete('/api/urls/nonexistent')
        .expect(404);
    });
  });

  describe('GET /:code (redirect)', () => {
    it('should redirect to original URL', async () => {
      await request(app)
        .post('/api/shorten')
        .send({ url: 'https://example.com/target', code: 'goto' });

      const response = await request(app)
        .get('/goto')
        .expect(302);

      expect(response.headers.location).toBe('https://example.com/target');
    });

    it('should return 404 for non-existent code', async () => {
      await request(app)
        .get('/nonexistent')
        .expect(404);
    });
  });
});
