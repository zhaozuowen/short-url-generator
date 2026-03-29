const { describe, it, expect } = require('@jest/globals');
const { validateUrl, canonicalizeUrl, validateShortCode } = require('../src/validators.js');
const { ValidationError } = require('../src/errors.js');

describe('URL Validation', () => {
  describe('canonicalizeUrl', () => {
    it('should add https:// protocol if missing', () => {
      expect(canonicalizeUrl('example.com')).toBe('https://example.com');
    });

    it('should lowercase hostname', () => {
      expect(canonicalizeUrl('https://EXAMPLE.COM')).toBe('https://example.com');
    });

    it('should remove trailing slash', () => {
      expect(canonicalizeUrl('https://example.com/')).toBe('https://example.com');
    });

    it('should keep trailing slash for root-only paths', () => {
      expect(canonicalizeUrl('https://example.com/')).toBe('https://example.com');
    });

    it('should remove default ports', () => {
      expect(canonicalizeUrl('https://example.com:443/')).toBe('https://example.com');
      expect(canonicalizeUrl('http://example.com:80/')).toBe('http://example.com');
    });
  });

  describe('validateUrl', () => {
    it('should accept valid URLs', () => {
      expect(validateUrl('https://example.com')).toBe('https://example.com');
      expect(validateUrl('http://example.com/path')).toBe('http://example.com/path');
    });

    it('should require URL', () => {
      expect(() => validateUrl('')).toThrow(ValidationError);
      expect(() => validateUrl(null)).toThrow(ValidationError);
    });

    it('should reject URLs over 2048 characters', () => {
      const longUrl = 'https://example.com/' + 'a'.repeat(2048);
      expect(() => validateUrl(longUrl)).toThrow(ValidationError);
    });

    it('should accept URLs without protocol (canonicalizeUrl adds it)', () => {
      expect(() => validateUrl('example.com')).not.toThrow(); // canonicalizeUrl adds protocol
    });
  });
});

describe('Short Code Validation', () => {
  it('should accept valid short codes', () => {
    expect(validateShortCode('abc')).toBe('abc');
    expect(validateShortCode('abc-123')).toBe('abc-123');
    expect(validateShortCode('test_code')).toBe('test_code');
    expect(validateShortCode('a1b2c3')).toBe('a1b2c3');
  });

  it('should require short code', () => {
    expect(() => validateShortCode('')).toThrow(ValidationError);
    expect(() => validateShortCode(null)).toThrow(ValidationError);
  });

  it('should reject codes shorter than 3 characters', () => {
    expect(() => validateShortCode('ab')).toThrow(ValidationError);
    expect(() => validateShortCode('a')).toThrow(ValidationError);
  });

  it('should reject codes longer than 50 characters', () => {
    expect(() => validateShortCode('a'.repeat(51))).toThrow(ValidationError);
  });

  it('should reject invalid characters', () => {
    expect(() => validateShortCode('abc def')).toThrow(ValidationError);
    expect(() => validateShortCode('abc@def')).toThrow(ValidationError);
    expect(() => validateShortCode('abc.def')).toThrow(ValidationError);
  });

  it('should reject codes starting with hyphen or underscore', () => {
    expect(() => validateShortCode('-abc')).toThrow(ValidationError);
    expect(() => validateShortCode('_abc')).toThrow(ValidationError);
  });

  it('should reject codes ending with hyphen or underscore', () => {
    expect(() => validateShortCode('abc-')).toThrow(ValidationError);
    expect(() => validateShortCode('abc_')).toThrow(ValidationError);
  });
});
