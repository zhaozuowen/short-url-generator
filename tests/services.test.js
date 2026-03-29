const { describe, it, expect, beforeEach, afterEach } = require('@jest/globals');
const { initDb, closeDb } = require('../src/db/index.js');
const { createUrl, getUrl, listUrls, deleteUrl } = require('../src/services/url.js');
const { recordClick, getStats } = require('../src/services/analytics.js');
const { NotFoundError, ConflictError } = require('../src/errors.js');

describe('URL Service', () => {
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

  describe('createUrl', () => {
    it('should create URL with auto-generated short code', () => {
      const url = createUrl('https://example.com/test');

      expect(url).toBeDefined();
      expect(url.originalUrl).toBe('https://example.com/test');
      expect(url.shortCode).toBeDefined();
      expect(url.clicks).toBe(0);
    });

    it('should create URL with custom short code', () => {
      const url = createUrl('https://example.com/test', 'mycode');

      expect(url.shortCode).toBe('mycode');
      expect(url.originalUrl).toBe('https://example.com/test');
    });

    it('should reject duplicate custom codes', () => {
      createUrl('https://example.com/one', 'taken');

      expect(() => createUrl('https://example.com/two', 'taken'))
        .toThrow(ConflictError);
    });

    it('should generate different codes for different URLs', () => {
      const url1 = createUrl('https://example.com/one');
      const url2 = createUrl('https://example.com/two');

      expect(url1.shortCode).not.toBe(url2.shortCode);
    });
  });

  describe('getUrl', () => {
    it('should retrieve URL by short code', () => {
      createUrl('https://example.com/test', 'findme');
      const url = getUrl('findme');

      expect(url).toBeDefined();
      expect(url.shortCode).toBe('findme');
      expect(url.originalUrl).toBe('https://example.com/test');
    });

    it('should throw NotFoundError for non-existent code', () => {
      expect(() => getUrl('nonexistent')).toThrow(NotFoundError);
    });

    it('should not return soft-deleted URLs', () => {
      createUrl('https://example.com/test', 'deleted');
      deleteUrl('deleted');

      expect(() => getUrl('deleted')).toThrow(NotFoundError);
    });
  });

  describe('listUrls', () => {
    it('should return empty array when no URLs', () => {
      const urls = listUrls();

      expect(urls).toEqual([]);
    });

    it('should return all URLs', () => {
      createUrl('https://example.com/one', 'first');
      createUrl('https://example.com/two', 'second');

      const urls = listUrls();

      expect(urls).toHaveLength(2);
    });

    it('should not include soft-deleted URLs', () => {
      createUrl('https://example.com/one', 'keep');
      createUrl('https://example.com/two', 'delete');
      deleteUrl('delete');

      const urls = listUrls();

      expect(urls).toHaveLength(1);
      expect(urls[0].shortCode).toBe('keep');
    });
  });

  describe('deleteUrl', () => {
    it('should soft delete URL', () => {
      createUrl('https://example.com/test', 'delme');
      deleteUrl('delme');

      // Should not be found via getUrl
      expect(() => getUrl('delme')).toThrow(NotFoundError);
    });

    it('should throw NotFoundError for non-existent code', () => {
      expect(() => deleteUrl('nonexistent')).toThrow(NotFoundError);
    });
  });
});

describe('Analytics Service', () => {
  const testDbPath = './data/test-analytics.db';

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

  describe('recordClick', () => {
    it('should record click and increment counter', () => {
      const url = createUrl('https://example.com/test', 'clickme');
      const initialClicks = url.clicks;

      recordClick(url.id, '127.0.0.1', 'Mozilla/5.0', 'https://google.com');

      const updated = getUrl('clickme');
      expect(updated.clicks).toBe(initialClicks + 1);
    });
  });

  describe('getStats', () => {
    it('should return zero stats for new URL', () => {
      createUrl('https://example.com/test', 'statsme');

      const stats = getStats('statsme');

      expect(stats.totalClicks).toBe(0);
      expect(stats.firstClick).toBeNull();
      expect(stats.referrers).toEqual([]);
    });

    it('should return stats after clicks', () => {
      const url = createUrl('https://example.com/test', 'statsme');
      recordClick(url.id, '127.0.0.1', 'Mozilla/5.0', 'https://google.com');
      recordClick(url.id, '127.0.0.1', 'Mozilla/5.0', 'https://twitter.com');

      const stats = getStats('statsme');

      expect(stats.totalClicks).toBe(2);
      expect(stats.firstClick).not.toBeNull();
      expect(stats.lastClick).not.toBeNull();
      expect(stats.referrers).toHaveLength(2);
    });

    it('should throw NotFoundError for non-existent code', () => {
      expect(() => getStats('nonexistent')).toThrow(NotFoundError);
    });
  });
});
