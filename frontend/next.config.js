/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ["res.cloudinary.com", "maps.googleapis.com"],
  },
  async rewrites() {
    const apiBase = process.env.BACKEND_URL || "http://localhost:4000";
    return [
      {
        source: "/api/:path*",
        destination: `${apiBase}/api/:path*`,
      },
    ];
  },
};

if (process.env.NODE_ENV === "development") {
  module.exports = nextConfig;
} else {
  const withPWA = require("next-pwa")({
    dest: "public",
    register: true,
    skipWaiting: true,
  });

  module.exports = withPWA(nextConfig);
}
