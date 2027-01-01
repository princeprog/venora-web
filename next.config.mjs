/** Where the Venora API runs. Server-only: the browser always calls this app's /api proxy. */
const apiOrigin = process.env.VENORA_API_URL ?? "http://localhost:8080"

/**
 * How long browsers keep to https after one visit over it, read at build time. Browsers ignore the header on plain
 * http, so local and e2e runs are unaffected. Start a first deployment low (300) and raise it once https is proven.
 */
const hstsMaxAge = Number(process.env.VENORA_HSTS_MAX_AGE ?? 31536000)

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
        // The content security policy is per page, with a nonce, in proxy.ts.
        headers: [
          { key: "Strict-Transport-Security", value: `max-age=${hstsMaxAge}` },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // No sign-in or payment popups depend on window.opener (payments are manual), so pages keep their own
          // browsing context group, and no other site may embed or read Venora's responses.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          // Powerful features off by default. The camera stays available to Venora's own pages only, for the front
          // desk's QR check-in; pages load once and then navigate in the browser, so it cannot be limited per route.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
    ]
  },
}

export default nextConfig
