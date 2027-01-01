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
