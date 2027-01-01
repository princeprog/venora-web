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

/** How a booking was made. */
export const BOOKING_SOURCE: Record<string, string> = {
  online: "Online",
  walk_in: "Walk-in",
  phone: "Phone",
  waitlist: "Waiting list",
  series: "Repeat booking",
  play: "Venora Play",
}

/** A request for a taken time, from joining until it is booked or closed. */
export const WAITLIST_STATE: Record<string, Label> = {
  waiting: { label: "Waiting", tone: "info" },
  offered: { label: "Offer sent", tone: "warning" },
  booked: { label: "Booked", tone: "success" },
  lapsed: { label: "Closed, no answer", tone: "neutral" },
  canceled: { label: "Closed", tone: "neutral" },
}

/** Who made a booking change. */
export const CHANGE_SOURCE: Record<string, string> = {
  guest: "Guest",
  staff: "Staff",
  system: "Venora",
  admin: "Venora support",
}

/** The record an activity entry is about. */
export const ACTIVITY_SUBJECT: Record<string, string> = {
  reservation: "Booking",
  contribution_return: "Venora Play return",
  refund: "Refund",
  register_shift: "Register shift",
  blocked_schedule: "Closure",
  space: "Space",
  branch: "Branch",
  waitlist_entry: "Waiting list",
  reservation_series: "Repeat booking",
  additional_service: "Service",
  business: "Business",
  business_member: "Staff member",
  invitation: "Invitation",
  role: "Role",
  subscription: "Subscription",
  calendar_exception: "Special date",
  resource: "Court section",
  support_case: "Support case",
  customer: "Guest",
  membership: "Membership",
  voucher: "Voucher",
}

/** "booking.change_approved" reads "Change approved"; "booking.no_show" reads "No-show". */
export function activityLabel(action: string): string {
  const booking = action.startsWith("booking.") ? RESERVATION_STATUS[action.slice("booking.".length)] : undefined
  if (booking) return booking.label
  const last = action.slice(action.indexOf(".") + 1).replaceAll("_", " ")
  return last.charAt(0).toUpperCase() + last.slice(1)
}

/** Why a date of a repeat booking cannot be booked (from the series preview). */
export const SERIES_DATE_PROBLEM: Record<string, string> = {
  not_bookable: "Not taking bookings",
  duration: "Length not allowed that day",
  closed: "Closed",
  too_soon: "Too soon to book",
  taken: "Already taken",
}

/** A guest's membership. A current one is active and valid today. */
export const MEMBERSHIP_STATE: Record<string, Label> = {
  current: { label: "Current", tone: "success" },
  upcoming: { label: "Starts later", tone: "info" },
  lapsed: { label: "Ended", tone: "neutral" },
  canceled: { label: "Canceled", tone: "neutral" },
}

/** A voucher by its dates, limits and switch right now. */
export const VOUCHER_STATUS: Record<string, Label> = {
  open: { label: "Open", tone: "success" },
  scheduled: { label: "Starts later", tone: "info" },
  ended: { label: "Ended", tone: "neutral" },
  used_up: { label: "Used up", tone: "warning" },
  off: { label: "Turned off", tone: "neutral" },
}

/** One booking's use of a voucher: held with the booking, used once it is confirmed. */
export const REDEMPTION_STATE: Record<string, Label> = {
  held: { label: "Held with a booking", tone: "info" },
  used: { label: "Used", tone: "success" },
  released: { label: "Released", tone: "neutral" },
}

/** A part of the cost shared with another player. */
export const SHARE_STATE: Record<string, Label> = {
  open: { label: "Not paid yet", tone: "warning" },
  under_review: { label: "Payment being checked", tone: "info" },
  paid: { label: "Paid", tone: "success" },
  canceled: { label: "Canceled", tone: "neutral" },
  closed: { label: "Closed", tone: "neutral" },
}

/** A player's payment toward a share. */
export const CONTRIBUTION_STATE: Record<string, Label> = {
  submitted: { label: "Being checked", tone: "info" },
  confirmed: { label: "Confirmed", tone: "success" },
  rejected: { label: "Not accepted", tone: "danger" },
}

/** Venora Play: a game's sign-ups. */
export const GAME_STATE: Record<string, Label> = {
  draft: { label: "Private draft", tone: "neutral" },
  open: { label: "Open for sign-ups", tone: "success" },
  paused: { label: "Sign-ups paused", tone: "warning" },
  closed: { label: "Sign-ups closed", tone: "neutral" },
  canceled: { label: "Canceled", tone: "danger" },
}

/** A player's place in a game. */
export const PLAYER_STATE: Record<string, Label> = {
  requested: { label: "Asked to join", tone: "info" },
  joined: { label: "In the game", tone: "success" },
  waiting: { label: "In the queue", tone: "warning" },
  offered: { label: "Place offered", tone: "info" },
  left: { label: "Left", tone: "neutral" },
  removed: { label: "Removed", tone: "danger" },
  declined: { label: "Not accepted", tone: "neutral" },
  lapsed: { label: "Offer ran out", tone: "neutral" },
}

/** Money a player asked back. */
export const RETURN_STATUS: Record<string, Label> = {
  requested: { label: "Asked back", tone: "warning" },
  refunding: { label: "Refund in progress", tone: "info" },
  completed: { label: "Returned", tone: "success" },
  declined: { label: "Not returned", tone: "neutral" },
}

export const GAME_LEVEL: Record<string, string> = {
  all: "All levels",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
}

export const JOINING: Record<string, string> = {
  open: "First come, first served",
  approval: "The organizer accepts each player",
}
