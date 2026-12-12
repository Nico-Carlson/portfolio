/** @type {import('next').NextConfig} */
const coffeeTrackerUrl = (
  process.env.COFFEE_TRACKER_URL || "http://127.0.0.1:8001"
).replace(/\/+$/, "");

const nextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  async rewrites() {
    return [
      { source: "/coffee-tracker", destination: `${coffeeTrackerUrl}/` },
      { source: "/coffee-tracker/:path*", destination: `${coffeeTrackerUrl}/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};
export default nextConfig;
