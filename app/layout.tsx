import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { headers } from "next/headers"
import type { ReactNode } from "react"

import { Providers } from "./providers"
import "./globals.css"

const fontSans = Inter({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: { default: "Venora", template: "%s · Venora" },
  description: "Court booking and front desk for sports venues in the Philippines.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
}

/**
 * The Trusted Types `default` policy required by the content security policy (see `proxy.ts`). Next.js loads later
 * chunks by setting a script's `src` to a string, so this allows script URLs from this app's own `/_next/` folder and
 * refuses every other script URL. It defines no HTML or script conversion, so string HTML still never reaches a sink.
 * It returns the value unchanged: the chunk loader finds its scripts again by their exact `src` attribute.
 */
const TRUSTED_TYPES_POLICY = `if (window.trustedTypes && trustedTypes.createPolicy) {
  trustedTypes.createPolicy("default", {
    createScriptURL: function (value) {
      var url = new URL(value, document.baseURI);
      if (url.origin === location.origin && url.pathname.indexOf("/_next/") === 0) return value;
      throw new TypeError("Blocked a script from " + url.origin + url.pathname);
    },
  });
}`

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Every page is rendered per request so its scripts carry this response's nonce.
  const nonce = (await headers()).get("x-nonce") ?? undefined
  return (
    <html lang="en" suppressHydrationWarning className={fontSans.variable}>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: TRUSTED_TYPES_POLICY }} />
      </head>
      <body className="antialiased">
        <Providers nonce={nonce}>{children}</Providers>
      </body>
    </html>
  )
}
