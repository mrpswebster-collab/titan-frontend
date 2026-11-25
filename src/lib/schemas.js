import { z } from 'zod';

/**
 * TickerSchema: Validates institutional ticker symbols.
 * Accepts uppercase alphanumeric symbols and dot notation (e.g. BHP, CBA, BRK.B) up to 10 chars.
 */
export const TickerSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, 'Ticker required')
  .max(10, 'Ticker too long')
  .regex(/^[A-Z0-9.]{1,10}$/, 'Invalid ticker format');

/**
 * CapitalSchema: Coerces and validates positive numeric bounds within allowable capital pot limits ($1k to $10,000,000).
 */
export const CapitalSchema = z.coerce
  .number()
  .finite('Capital pot must be a finite number')
  .min(1000, 'Minimum capital pot is $1,000')
  .max(10000000, 'Maximum capital pot is $10,000,000');

/**
 * PinSchema: Validates sovereign authentication / setup 4 to 6 numeric digit PIN.
 */
export const PinSchema = z
  .string()
  .trim()
  .regex(/^\d{4,6}$/, 'PIN must be 4 to 6 numeric digits');

/**
 * ExchangeStatusSchema: Validates real-time exchange status and health payloads.
 */
export const ExchangeStatusSchema = z
  .object({
    exchange: z.string(),
    status: z.union([z.enum(['ONLINE', 'DEGRADED', 'OFFLINE']), z.string()]),
    latency_ms: z.number().nonnegative().optional(),
    timestamp: z.union([z.string(), z.number()]).optional()
  })
  .passthrough();

/**
 * ScannerRadarSchema: Validates quantitative scanner radar feed items.
 */
export const ScannerRadarSchema = z
  .object({
    ticker: TickerSchema,
    name: z.string().optional(),
    price: z.number().positive('Price must be positive'),
    change: z.number().optional(),
    conviction: z.string().optional(),
    rsi: z.number().optional(),
    macd: z.string().optional(),
    obv: z.string().optional(),
    currency: z.string().optional(),
    sector: z.string().optional()
  })
  .passthrough();
