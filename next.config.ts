import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    output: 'standalone',
    experimental: { serverActions: { bodySizeLimit: '18mb' } },
};

export default nextConfig;
