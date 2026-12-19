import { z } from 'zod';

export const UuidSchema = z.string().uuid();

export const CorrelationIdSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9._-]+$/);

export const IsoTimestampSchema = z.string().datetime({ offset: true });

export const CurrencyCodeSchema = z
  .string()
  .length(3)
  .regex(/^[A-Z]{3}$/);

/**
 * Monetary representation using integer minor units (e.g., cents).
 * Floating-point numbers are strictly rejected.
 */
export const MoneySchema = z
  .object({
    amountMinor: z.number().int().safe().nonnegative(),
    currencyCode: CurrencyCodeSchema,
  })
  .strict();

export const CursorPaginationQuerySchema = z
  .object({
    cursor: z.string().min(1).max(256).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  })
  .strict();

export type Money = z.infer<typeof MoneySchema>;
export type CursorPaginationQuery = z.infer<typeof CursorPaginationQuerySchema>;
