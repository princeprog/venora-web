import Link from "next/link"

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
        V
      </span>
      Venora
    </Link>
  )
}
