/**
 * Content security policy violations from browsers (`report-to csp` and the older `report-uri`, see `proxy.ts`).
 * Each is logged as one line so a regression after a release shows in the server log. Anyone can post here, so the
 * body is capped, the log is limited per minute, and nothing that may identify a person is kept: no query strings,
 * and path segments long enough to be a booking link token are masked.
 */

const MAX_BYTES = 16 * 1024
const MAX_LINES_PER_MINUTE = 60

let windowStartedAt = 0
let linesInWindow = 0

type Violation = {
  page: string
  directive: string
  blocked: string
  sample: string
  disposition: string
}

export async function POST(request: Request) {
  const body = await readCapped(request)
  if (body === null) return new Response(null, { status: 413 })

  let parsed: unknown
  try {
    parsed = JSON.parse(body)
  } catch {
    return new Response(null, { status: 400 })
  }
  for (const violation of violations(parsed).slice(0, 10)) {
    if (!mayLog()) break
    console.warn("CSP violation", violation)
  }
  return new Response(null, { status: 204 })
}

async function readCapped(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return null
  const reader = request.body?.getReader()
  if (!reader) return ""
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

/** Reporting API batches (`application/reports+json`) and the older single `csp-report` object. */
function violations(parsed: unknown): Violation[] {
  const reports = Array.isArray(parsed) ? parsed : [parsed]
  return reports.flatMap((report) => {
    if (!isObject(report)) return []
    const body = isObject(report.body) ? report.body : isObject(report["csp-report"]) ? report["csp-report"] : null
    if (!body) return []
    return [
      {
        page: safeUrl(body.documentURL ?? body["document-uri"]),
        directive: text(body.effectiveDirective ?? body["effective-directive"] ?? body["violated-directive"], 60),
        blocked: safeUrl(body.blockedURL ?? body["blocked-uri"]),
        sample: text(body.sample ?? body["script-sample"], 40),
        disposition: text(body.disposition, 10),
      },
    ]
  })
}

/** Keeps the origin and path, drops the query and fragment, and masks token-like path segments. */
function safeUrl(value: unknown): string {
  const raw = text(value, 500)
  if (!raw || !raw.includes(":")) return raw // "inline", "eval", "trusted-types-sink" and the like
  try {
    const url = new URL(raw)
    const path = url.pathname
      .split("/")
      .map((segment) => (segment.length >= 20 ? "…" : segment))
      .join("/")
    return url.origin === "null" ? url.protocol : `${url.origin}${path}`
  } catch {
    return "(unreadable)"
  }
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max) : ""
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function mayLog(): boolean {
  const now = Date.now()
  if (now - windowStartedAt > 60_000) {
    windowStartedAt = now
    linesInWindow = 0
  }
  linesInWindow += 1
  return linesInWindow <= MAX_LINES_PER_MINUTE
}
