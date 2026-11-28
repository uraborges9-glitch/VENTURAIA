import { imageHosts } from './image-hosts.config.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  productionBrowserSourceMaps: true,
  serverExternalPackages: ['ffmpeg-static'],
  distDir: process.env.DIST_DIR || '.next',

  typescript: {
    ignoreBuildErrors: true,
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  images: {
    remotePatterns: imageHosts,
    minimumCacheTTL: 60,
    qualities: [75, 85, 100],
  },

  async rewrites() {
    const defaultRoute = '/api/ventura/integration/ventura_chat';
    const raw = (process.env.VENTURA_API_ROUTE || '').trim();
    if (!raw || /^https?:\/\//i.test(raw)) return [];
    const route = `/${raw.replace(/^\/+|\/+$/g, '')}`;
    if (route === '/' || route === defaultRoute || !route.startsWith('/api/')) return [];
    return [{ source: route, destination: defaultRoute }];
  }
};
export default nextConfig;