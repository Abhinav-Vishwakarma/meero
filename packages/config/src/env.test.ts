import { describe, expect, it } from 'vitest';
import { CoreEnvSchema, parseEnv } from './env.js';

describe('parseEnv', () => {
  it('parses valid core environment variables', () => {
    const env = parseEnv(CoreEnvSchema, {
      NODE_ENV: 'test',
      APP_URL: 'http://localhost:3000',
      API_URL: 'http://localhost:3001',
      LOG_LEVEL: 'warn',
    });
    expect(env.NODE_ENV).toBe('test');
    expect(env.LOG_LEVEL).toBe('warn');
  });

  it('throws descriptive error without leaking secret values', () => {
    expect(() =>
      parseEnv(CoreEnvSchema, {
        NODE_ENV: 'development',
        APP_URL: 'not-a-url',
        API_URL: 'super-secret-value',
      }),
    ).toThrow(/APP_URL/);

    try {
      parseEnv(CoreEnvSchema, {
        APP_URL: 'not-a-url',
        API_URL: 'super-secret-value-12345',
      });
    } catch (err) {
      expect(String(err)).not.toContain('super-secret-value-12345');
    }
  });
});
