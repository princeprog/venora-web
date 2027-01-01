import { expect, test } from "./support/test"

/** The policy from proxy.ts and the companion headers from next.config.mjs, on a page anyone can open. */
test("pages carry a per-response script nonce, Trusted Types and the companion security headers", async ({ request }) => {
  const first = await request.get("/login")
  const second = await request.get("/login")
  const policy = first.headers()["content-security-policy"]

  expect(policy).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]{20,}' 'strict-dynamic'/)
  expect(policy).toContain("object-src 'none'")
  expect(policy).toContain("base-uri 'none'")
  expect(policy).toContain("frame-ancestors 'none'")
  expect(policy).toContain("require-trusted-types-for 'script'")
  expect(policy).toContain("report-to csp")
  expect(policy).not.toContain("unsafe-eval")
  const nonce = (value: string) => value.match(/'nonce-([^']+)'/)?.[1]
  expect(nonce(second.headers()["content-security-policy"])).not.toBe(nonce(policy))

  const headers = first.headers()
  expect(headers["reporting-endpoints"]).toBe('csp="/csp-report"')
  expect(headers["x-frame-options"]).toBe("DENY")
  expect(headers["x-content-type-options"]).toBe("nosniff")
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin")
  expect(headers["cross-origin-resource-policy"]).toBe("same-origin")
  expect(headers["strict-transport-security"]).toMatch(/^max-age=\d+$/)
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin")
})

test("the violation endpoint takes browser reports and refuses oversized bodies", async ({ request }) => {
  const report = [
    {
      type: "csp-violation",
      url: "http://localhost:3100/booking/abcdefghijklmnopqrstuvwxyz0123456789",
      body: {
        documentURL: "http://localhost:3100/booking/abcdefghijklmnopqrstuvwxyz0123456789?code=123456",
        effectiveDirective: "script-src-elem",
        blockedURL: "https://example.com/tracker.js?id=1",
        disposition: "enforce",
      },
    },
  ]
  const taken = await request.post("/csp-report", {
    data: JSON.stringify(report),
    headers: { "Content-Type": "application/reports+json" },
  })
  expect(taken.status()).toBe(204)

  const tooLarge = await request.post("/csp-report", {
    data: "x".repeat(17 * 1024),
    headers: { "Content-Type": "application/csp-report" },
  })
  expect(tooLarge.status()).toBe(413)
})
