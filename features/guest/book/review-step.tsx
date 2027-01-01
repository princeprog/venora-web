"use client"

import type { FormEvent, ReactNode } from "react"

import { CheckboxField } from "@/components/shared/form-fields"
import { FormAlert } from "@/components/shared/form-alert"
import { BookingSummary } from "@/features/guest/components/booking-summary"
import { formatDuration, formatPeso } from "@/lib/format"
import type { Alternative, Quote } from "@/services/guest/booking.service"
import { Alternatives } from "./alternatives"
import type { ContactDetails } from "./contact-step"

/** Step 3: the quoted price line by line, the venue's terms, and the hold. */
export function ReviewStep({
  formId,
  quote,
  details,
  destination,
  accepted,
  onAccepted,
  error,
  notice,
  alternatives,
  onAlternative,
  onSubmit,
  voucher,
}: {
  formId: string
  quote: Quote
  details: ContactDetails
  destination: string
  accepted: boolean
  onAccepted: (accepted: boolean) => void
  error: string | null
  notice: string | null
  alternatives: Alternative[]
  onAlternative: (alternative: Alternative) => void
  onSubmit: () => void
  /** The voucher form. It sits outside the review form, because forms cannot be nested. */
  voucher?: ReactNode
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <div className="grid gap-6">
      {notice && (
        <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          {notice}
        </p>
      )}
      <BookingSummary
        spaceName={quote.spaceName}
        place={quote.branchName}
        date={quote.date}
        start={quote.start}
        end={quote.end}
        total={quote.total}
        deposit={quote.deposit}
      >
        <table className="w-full text-sm">
          <caption className="sr-only">Price</caption>
          <tbody>
            {quote.lines.map((line, index) => (
              <tr key={`${line.kind}-${index}`} className="border-t">
                <th scope="row" className="py-2 pr-3 text-left font-normal">
                  {line.label}
                  {line.kind === "extra" && line.quantity > 1 ? ` × ${line.quantity}` : ""}
                </th>
                <td className={`py-2 text-right tabular-nums${line.kind === "discount" ? " text-emerald-700 dark:text-emerald-400" : ""}`}>
                  {formatPeso(line.amount)}
                </td>
              </tr>
            ))}
            <tr className="border-t font-medium">
              <th scope="row" className="py-2 pr-3 text-left">
                Total
              </th>
              <td className="py-2 text-right tabular-nums">{formatPeso(quote.total)}</td>
            </tr>
          </tbody>
        </table>
      </BookingSummary>

      {voucher}

      <div className="grid gap-1 text-sm">
        <p>
          <span className="font-medium">{details.name}</span> · {destination}
        </p>
        {quote.deposit > 0 ? (
          <>
            <p className="text-muted-foreground">
              Pay the {formatPeso(quote.deposit)} deposit within {formatDuration(quote.holdMin)} after holding, or the time
              is released. Pay the {formatPeso(quote.balance)} balance at the venue.
            </p>
            <p className="text-muted-foreground">
              Cancel at least {formatDuration(quote.cancelMin)} before the start to get verified payments back. After
              that, the deposit is kept as a fee.
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">No deposit is needed. Pay {formatPeso(quote.total)} at the venue.</p>
        )}
      </div>

      {quote.terms.text && (
        <details className="rounded-lg border bg-background p-3 text-sm">
          <summary className="cursor-pointer font-medium">Venue terms</summary>
          <p className="mt-2 whitespace-pre-line text-muted-foreground">{quote.terms.text}</p>
        </details>
      )}

      <form id={formId} method="post" onSubmit={submit} className="grid gap-6">
      <CheckboxField
        label="I accept the venue's terms and the deposit and cancellation rules above."
        name="acceptTerms"
        required
        checked={accepted}
        onChange={(event) => onAccepted(event.currentTarget.checked)}
      />

      {alternatives.length > 0 ? (
        <Alternatives alternatives={alternatives} onPick={onAlternative} />
      ) : (
        <FormAlert message={error} />
      )}
      </form>
    </div>
  )
}
