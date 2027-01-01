/** Where the Venora API runs. Server-only: the browser always calls this app's /api proxy. */
const apiOrigin = process.env.VENORA_API_URL ?? "http://localhost:8080"

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Browser tests build into their own folder so they never replace a normal build.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: {
    unoptimized: true,
  },
  // One origin for the browser: the session and CSRF cookies stay first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }]
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ]
  },
}

export default nextConfig
