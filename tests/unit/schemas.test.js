import { describe, it, expect } from 'vitest';
import {
  TickerSchema,
  CapitalSchema,
  PinSchema,
  ExchangeStatusSchema,
  ScannerRadarSchema
} from '../../src/lib/schemas';

describe('Zod Runtime Validation Schemas (Unit)', () => {
  describe('TickerSchema', () => {
    it('validates and normalizes valid ticker symbols to uppercase', () => {
      expect(TickerSchema.parse('bhp')).toBe('BHP');
      expect(TickerSchema.parse('  cba  ')).toBe('CBA');
      expect(TickerSchema.parse('WA1')).toBe('WA1');
      expect(TickerSchema.parse('BRK.B')).toBe('BRK.B');
    });

    it('rejects empty, overlong, or invalid formatted tickers', () => {
      expect(() => TickerSchema.parse('')).toThrow();
      expect(() => TickerSchema.parse('TOOLONGTICKER123')).toThrow();
      expect(() => TickerSchema.parse('BHP$@')).toThrow();
    });
  });

  describe('CapitalSchema', () => {
    it('accepts valid capital values within allowable bounds ($1k to $10M)', () => {
      expect(CapitalSchema.parse(1000)).toBe(1000);
      expect(CapitalSchema.parse(25000)).toBe(25000);
      expect(CapitalSchema.parse(10000000)).toBe(10000000);
      expect(CapitalSchema.parse('50000')).toBe(50000);
    });

    it('rejects values below $1,000 or above $10,000,000', () => {
      expect(() => CapitalSchema.parse(999)).toThrow();
      expect(() => CapitalSchema.parse(10000001)).toThrow();
      expect(() => CapitalSchema.parse(-5000)).toThrow();
      expect(() => CapitalSchema.parse('invalid')).toThrow();
    });
  });

  describe('PinSchema', () => {
    it('accepts 4 to 6 digit numeric strings', () => {
      expect(PinSchema.parse('1234')).toBe('1234');
      expect(PinSchema.parse('12345')).toBe('12345');
      expect(PinSchema.parse('123456')).toBe('123456');
      expect(PinSchema.parse('0000')).toBe('0000');
    });

    it('rejects non-numeric characters and out-of-range lengths', () => {
      expect(() => PinSchema.parse('123')).toThrow();
      expect(() => PinSchema.parse('1234567')).toThrow();
      expect(() => PinSchema.parse('12a4')).toThrow();
      expect(() => PinSchema.parse('abcd')).toThrow();
    });
  });

  describe('ExchangeStatusSchema', () => {
    it('validates compliant exchange status payloads', () => {
      const payload = {
        exchange: 'ASX',
        status: 'ONLINE',
        latency_ms: 14.5,
        timestamp: '2026-11-25T08:00:00Z'
      };
      const result = ExchangeStatusSchema.parse(payload);
      expect(result.exchange).toBe('ASX');
      expect(result.status).toBe('ONLINE');
    });

    it('rejects payloads missing exchange identifier', () => {
      expect(() => ExchangeStatusSchema.parse({ status: 'ONLINE' })).toThrow();
    });
  });

  describe('ScannerRadarSchema', () => {
    it('validates radar items with valid tickers and positive prices', () => {
      const item = {
        ticker: 'WA1',
        name: 'WA1 Resources Ltd',
        price: 14.75,
        conviction: 'C:9',
        sector: 'MINING'
      };
      const result = ScannerRadarSchema.parse(item);
      expect(result.ticker).toBe('WA1');
      expect(result.price).toBe(14.75);
    });

    it('rejects items with non-positive price or invalid ticker', () => {
      expect(() => ScannerRadarSchema.parse({ ticker: 'WA1', price: -5 })).toThrow();
      expect(() => ScannerRadarSchema.parse({ ticker: '', price: 10 })).toThrow();
    });
  });
});
