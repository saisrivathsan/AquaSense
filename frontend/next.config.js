/** @type {import("next").NextConfig} */
const nextConfig = {
  typescript: {
    // Skip type errors during build — we will fix incrementally
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "aquasense-media.s3.ap-south-1.amazonaws.com" },
      { protocol: "https", hostname: "storage.googleapis.com" },
      { protocol: "https", hostname: "placehold.co" },
    ],
  },
};
module.exports = nextConfig;