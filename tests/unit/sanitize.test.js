import { describe, it, expect } from 'vitest';
import { sanitizeText, sanitizeHtml } from '../../src/lib/sanitize';

describe('Sanitization Engine (Unit)', () => {
  describe('sanitizeText', () => {
    it('returns empty string for null or undefined', () => {
      expect(sanitizeText(null)).toBe('');
      expect(sanitizeText(undefined)).toBe('');
    });

    it('returns clean plain text unchanged', () => {
      const text = 'BHP Group quantitative exploration assay report';
      expect(sanitizeText(text)).toBe(text);
    });

    it('strips executable script tags and nested tags', () => {
      const malicious = '<script>alert("XSS")</script>Autonomous Thesis';
      expect(sanitizeText(malicious)).toBe('Autonomous Thesis');
    });

    it('strips inline HTML event handlers and img onerror tags', () => {
      const payload = '<img src="x" onerror="alert(1)" />High-Grade Mineralization';
      expect(sanitizeText(payload)).toBe('High-Grade Mineralization');
    });

    it('strips malicious anchor javascript payloads while preserving text', () => {
      const payload = '<a href="javascript:alert(1)">Autonomous Audit</a>';
      expect(sanitizeText(payload)).toBe('Autonomous Audit');
    });

    it('safely handles numeric and non-string inputs', () => {
      expect(sanitizeText(12345)).toBe('12345');
      expect(sanitizeText(0)).toBe('0');
    });
  });

  describe('sanitizeHtml', () => {
    it('returns empty string for null or undefined', () => {
      expect(sanitizeHtml(null)).toBe('');
      expect(sanitizeHtml(undefined)).toBe('');
    });

    it('preserves allowed safe markup formatting', () => {
      const safe = '<p>Analyst <strong>conviction</strong> is <em>high</em>. <code>RSI: 48.2</code></p>';
      const cleaned = sanitizeHtml(safe);
      expect(cleaned).toContain('<strong>conviction</strong>');
      expect(cleaned).toContain('<em>high</em>');
      expect(cleaned).toContain('<code>RSI: 48.2</code>');
    });

    it('strictly removes executable script and iframe tags', () => {
      const malicious = '<p>Thesis</p><script>window.pwn=true;</script><iframe src="//evil.com"></iframe>';
      const cleaned = sanitizeHtml(malicious);
      expect(cleaned).not.toContain('<script>');
      expect(cleaned).not.toContain('window.pwn');
      expect(cleaned).not.toContain('<iframe>');
      expect(cleaned).toContain('<p>Thesis</p>');
    });

    it('strips event handlers such as onerror and onclick', () => {
      const payload = '<span onclick="alert(1)" onerror="alert(2)">Safe Text</span>';
      const cleaned = sanitizeHtml(payload);
      expect(cleaned).not.toContain('onclick');
      expect(cleaned).not.toContain('onerror');
      expect(cleaned).toContain('Safe Text');
    });
  });
});
