import { formatPlainDate, lastDayBefore, dateOfInstant } from "@/lib/dates"
import { BILLING_TIME_ZONE, formatPercent, formatPeso } from "@/lib/format"
import type { Voucher } from "@/services/customers/voucher.service"

/** Voucher days are whole days in the Philippines; the end instant is midnight after the last day. */
export const VOUCHER_TIME_ZONE = BILLING_TIME_ZONE

export function voucherDiscount(v: Pick<Voucher, "kind" | "value">): string {
  return v.kind === "percent" ? `${formatPercent(v.value)} off` : `${formatPeso(v.value)} off`
}

export function voucherDays(v: Pick<Voucher, "startsAt" | "endsAt">): string {
  const first = dateOfInstant(v.startsAt, VOUCHER_TIME_ZONE)
  const last = lastDayBefore(v.endsAt, VOUCHER_TIME_ZONE)
  return first === last ? formatPlainDate(first) : `${formatPlainDate(first)} to ${formatPlainDate(last)}`
}
