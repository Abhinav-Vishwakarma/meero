import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@meero/ui', '@meero/contracts'],
  reactStrictMode: true,
};

export default nextConfig;
