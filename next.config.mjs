/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**" },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/resim-proxy/:path*",
        destination: "https://qpinyoszwdtcaxxbdnmm.supabase.co/storage/v1/object/public/:path*",
      },
    ];
  },
};

export default nextConfig;