import { encode } from "uqr"

/**
 * The booking's check-in code as a QR code, drawn as one SVG path from the module grid (no HTML strings). It
 * keeps dark modules on white in every theme, because scanners need the contrast. The reference is shown as text
 * too, for a desk without a camera.
 */
export function CheckInQr({ code, reference }: { code: string; reference: string }) {
  const { data, size } = encode(code, { ecc: "M", border: 2 })
  let path = ""
  data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`
    })
  )
  return (
    <figure className="grid justify-items-center gap-2">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`QR code to check in, booking ${reference}`}
        className="size-48 rounded-md bg-white"
        shapeRendering="crispEdges"
      >
        <path d={path} fill="#000" />
      </svg>
      <figcaption className="text-center text-sm">
        Booking <span className="font-mono font-medium">{reference}</span>
      </figcaption>
    </figure>
  )
}
