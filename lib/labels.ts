import type { Tone } from "@/components/shared/status-badge"

type Label = { label: string; tone: Tone }

export const INVITATION_STATUS: Record<string, Label> = {
  pending: { label: "Link not used yet", tone: "neutral" },
  awaiting_approval: { label: "Waiting for approval", tone: "warning" },
  accepted: { label: "Approved", tone: "success" },
  expired: { label: "Expired", tone: "neutral" },
  revoked: { label: "Cancelled", tone: "danger" },
}

export const INVITATION_PURPOSE: Record<string, string> = {
  first_owner: "First owner",
  ownership_transfer: "Ownership transfer",
  staff: "Staff",
}

export const DEMO_REQUEST_STATUS: Record<string, Label> = {
  new: { label: "New", tone: "info" },
  contacted: { label: "Contacted", tone: "warning" },
  converted: { label: "Business created", tone: "success" },
  declined: { label: "Declined", tone: "neutral" },
}

export const BUSINESS_STATE: Record<string, Label> = {
  pending: { label: "Waiting for owner", tone: "warning" },
  active: { label: "Active", tone: "success" },
  archived: { label: "Archived", tone: "neutral" },
}

export const MEMBER_STATUS: Record<string, Label> = {
  active: { label: "Active", tone: "success" },
  deactivated: { label: "Deactivated", tone: "neutral" },
}

/** From the role matrix (guide p. 4-6), as seeded by the API. */
export const PERMISSIONS: { code: string; label: string; ownerOnly?: boolean }[] = [
  { code: "calendar.view", label: "View calendar and daily activity" },
  { code: "bookings.manage", label: "Create, move or cancel bookings" },
  { code: "bookings.override_policy", label: "Book or change outside the booking policy" },
  { code: "payments.verify", label: "Verify payments and check in guests" },
  { code: "refunds.approve", label: "Approve refunds and policy exceptions" },
  { code: "venue.manage", label: "Change branches, spaces, hours and prices" },
  { code: "reports.view", label: "View financial reports and exports" },
  { code: "customers.manage", label: "View and manage customers" },
  { code: "staff.manage", label: "Invite staff and manage permissions", ownerOnly: true },
  { code: "billing.manage", label: "Manage the subscription and billing", ownerOnly: true },
]

export function labelFor(map: Record<string, Label>, value: string): Label {
  return map[value] ?? { label: value.replaceAll("_", " "), tone: "neutral" }
}

export const INVITATION_EVENT: Record<string, string> = {
  created: "Link created",
  claimed: "Link accepted, waiting for approval",
  approved: "Approved",
  rejected: "Rejected",
  replaced: "Replaced by a new link",
  revoked: "Cancelled",
  expired: "Expired",
}

export const VENUE_TYPES = [
  { value: "basketball", label: "Basketball courts" },
  { value: "badminton", label: "Badminton courts" },
  { value: "pickleball", label: "Pickleball courts" },
  { value: "multi_sport", label: "Multi-sport venue" },
]

export const SPACE_STATUS: Record<string, Label> = {
  active: { label: "Active", tone: "success" },
  inactive: { label: "Inactive", tone: "warning" },
  archived: { label: "Archived", tone: "neutral" },
}

export const RESOURCE_KIND: Record<string, string> = {
  section: "Court section",
  equipment: "Equipment",
  staff: "Staff",
}

export const EXTRA_KIND: Record<string, string> = {
  rental: "Rental",
  consumable: "Item for sale",
  service: "Service",
}

/** Booking status for guests and staff, always shown as text as well as color. */
export const RESERVATION_STATUS: Record<string, Label> = {
  held: { label: "Waiting for deposit", tone: "warning" },
  under_review: { label: "Payment being checked", tone: "info" },
  confirmed: { label: "Confirmed", tone: "success" },
  checked_in: { label: "Checked in", tone: "success" },
  completed: { label: "Completed", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  canceled: { label: "Canceled", tone: "neutral" },
  no_show: { label: "No-show", tone: "danger" },
}

export const PAYMENT_METHOD: Record<string, string> = {
  cash: "Cash",
  gcash: "GCash",
  maya: "Maya",
  bank_transfer: "Bank transfer",
}

/** A refund the venue owes a guest; money counts as returned only once it is completed. */
export const REFUND_STATE: Record<string, Label> = {
  pending: { label: "Waiting for approval", tone: "warning" },
  approved: { label: "Approved, not yet paid", tone: "info" },
  completed: { label: "Returned", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  rejected: { label: "Rejected", tone: "neutral" },
}

/** Venora subscription state, by the dates right now. */
export const SUBSCRIPTION_STATE: Record<string, Label> = {
  trialing: { label: "Free trial", tone: "info" },
  active: { label: "Active", tone: "success" },
  past_due: { label: "Payment overdue", tone: "warning" },
  canceled: { label: "Canceled", tone: "neutral" },
  expired: { label: "Expired", tone: "danger" },
  suspended: { label: "Suspended", tone: "danger" },
}

export const INVOICE_STATE: Record<string, Label> = {
  open: { label: "Open", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  void: { label: "Void", tone: "neutral" },
}

/** A payment reported to Venora; only a verified one pays the invoice. */
export const BILLING_PAYMENT_STATE: Record<string, Label> = {
  submitted: { label: "Being checked", tone: "info" },
  approved: { label: "Verified", tone: "success" },
  rejected: { label: "Not verified", tone: "danger" },
}
