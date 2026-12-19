import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino';

export const REDACT_PATHS: string[] = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  'password',
  'apiKey',
  'secret',
  'token',
  'clientKey',
  '*.password',
  '*.apiKey',
  '*.secret',
  '*.token',
  '*.clientKey',
  'authorization',
  'cookie',
];

export interface CreateLoggerOptions {
  name?: string;
  level?: LoggerOptions['level'];
  stream?: DestinationStream;
}

export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const pinoOptions: LoggerOptions = {
    name: options.name ?? 'meero-api',
    level: options.level ?? 'info',
    redact: {
      paths: REDACT_PATHS,
      censor: '[REDACTED]',
    },
  };
  return options.stream ? pino(pinoOptions, options.stream) : pino(pinoOptions);
}
