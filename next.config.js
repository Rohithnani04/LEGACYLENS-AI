/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Environment variables exposed to the browser
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  },

  // Turbopack configuration (Next.js 16+)
  turbopack: {
    // Empty config to silence the warning
  },

  // Experimental features
  experimental: {
    // Enable server actions for better form handling
    serverActions: {
      bodySizeLimit: '100mb', // Match MAX_UPLOAD_SIZE
    },
  },

  // Image optimization
  images: {
    domains: [],
  },

  // Server-side externals for native modules
  serverExternalPackages: ['better-sqlite3', 'neo4j-driver'],
};

module.exports = nextConfig;

// Made with Bob
