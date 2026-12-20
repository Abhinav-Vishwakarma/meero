import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@meero/ui', '@meero/contracts'],
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(__dirname, '../../'),
  outputFileTracingIncludes: {
    '/docs': ['../../docs/**/*.md'],
    '/docs/[[...slug]]': ['../../docs/**/*.md'],
  },
};

export default nextConfig;
