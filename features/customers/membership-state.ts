import { todayIn } from "@/lib/dates"
import { BILLING_TIME_ZONE } from "@/lib/format"
import { MEMBERSHIP_STATE } from "@/lib/labels"
import type { Membership } from "@/services/customers/customer.service"

/** Current, starts later, ended or canceled, by today in the Philippines (the API's `current` uses the same day). */
export function membershipState(m: Membership) {
  if (m.state === "canceled") return MEMBERSHIP_STATE.canceled
  if (m.current) return MEMBERSHIP_STATE.current
  return m.validFrom > todayIn(BILLING_TIME_ZONE) ? MEMBERSHIP_STATE.upcoming : MEMBERSHIP_STATE.lapsed
}
