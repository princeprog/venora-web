import { NextResponse, type NextRequest } from "next/server"

/** Where browsers send policy violations; `app/csp-report/route.ts` logs them. */
const REPORT_PATH = "/csp-report"

/**
 * A fresh Content Security Policy for every page. Scripts run only with this response's nonce, or when a script
 * that has it loads them ('strict-dynamic'), so injected markup cannot run code. Next.js reads the nonce from the
 * request's policy and puts it on its own scripts; the root layout passes it to the two inline scripts of ours.
 *
 * Trusted Types stop string assignments to script and HTML sinks outside development (the dev overlay and React's
 * debugging need them). The root layout's `default` policy lets this app's own `/_next/` chunks load and refuses the
 * rest. Styles keep 'unsafe-inline': components set inline style attributes, and a nonce would switch that off.
 */
function policy(nonce: string, dev: boolean) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'report-sample'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["require-trusted-types-for 'script'", "trusted-types default"]),
    `report-uri ${REPORT_PATH}`,
    "report-to csp",
  ].join("; ")
}

function newNonce() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}

export function proxy(request: NextRequest) {
  const nonce = newNonce()
  const header = policy(nonce, process.env.NODE_ENV === "development")

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", header)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set("Content-Security-Policy", header)
  response.headers.set("Reporting-Endpoints", `csp="${REPORT_PATH}"`)
  return response
}

export const config = {
  matcher: [
    {
      // Pages only: the API, built files, icons and the report endpoint need no policy of their own.
      source: "/((?!api/|_next/static|_next/image|favicon.ico|icon.svg|csp-report).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
