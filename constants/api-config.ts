// Public settings only. The browser calls the API through this app's /api proxy
// (next.config.mjs), so the session cookie stays first-party. Never put secrets here.
export const API_BASE_URL = "/api/v1"

const id = (value: string) => encodeURIComponent(value)

export const API_ENDPOINTS = {
  auth: {
    csrf: "/auth/csrf",
    register: "/auth/register",
    login: "/auth/login",
    logout: "/auth/logout",
    passwordReset: (token: string) => `/auth/password-resets/${id(token)}`,
  },
  account: {
    me: "/me",
    password: "/me/password",
    memberships: "/me/memberships",
  },
  plans: "/plans",
  demoRequests: {
    submit: "/demo-requests",
  },
  invitations: {
    preview: "/invitations/preview",
    accept: "/invitations/accept",
    approve: (invitationId: string) => `/invitations/${id(invitationId)}/approve`,
    reject: (invitationId: string) => `/invitations/${id(invitationId)}/reject`,
    resend: (invitationId: string) => `/invitations/${id(invitationId)}/resend`,
    revoke: (invitationId: string) => `/invitations/${id(invitationId)}/revoke`,
    events: (invitationId: string) => `/invitations/${id(invitationId)}/events`,
  },
  businesses: {
    detail: (businessId: string) => `/businesses/${id(businessId)}`,
    subscription: (businessId: string) => `/businesses/${id(businessId)}/subscription`,
    branches: (businessId: string) => `/businesses/${id(businessId)}/branches`,
    members: (businessId: string) => `/businesses/${id(businessId)}/members`,
    member: (businessId: string, memberId: string) => `/businesses/${id(businessId)}/members/${id(memberId)}`,
    deactivateMember: (businessId: string, memberId: string) =>
      `/businesses/${id(businessId)}/members/${id(memberId)}/deactivate`,
    roles: (businessId: string) => `/businesses/${id(businessId)}/roles`,
    role: (businessId: string, roleId: string) => `/businesses/${id(businessId)}/roles/${id(roleId)}`,
    staffInvites: (businessId: string) => `/businesses/${id(businessId)}/staff/invites`,
    branch: (businessId: string, branchId: string) => `/businesses/${id(businessId)}/branches/${id(branchId)}`,
    branchStatus: (businessId: string, branchId: string) =>
      `/businesses/${id(businessId)}/branches/${id(branchId)}/status`,
  },
  venue: {
    setup: (businessId: string) => `/businesses/${id(businessId)}/setup`,
    publish: (businessId: string) => `/businesses/${id(businessId)}/publish`,
    testBooking: (businessId: string) => `/businesses/${id(businessId)}/setup/test-booking`,
    categories: (businessId: string) => `/businesses/${id(businessId)}/space-categories`,
    amenities: (businessId: string) => `/businesses/${id(businessId)}/amenities`,
    spaces: (businessId: string) => `/businesses/${id(businessId)}/spaces`,
    space: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}`,
    spaceStatus: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}/status`,
    spacePublish: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}/publish`,
    spaceImages: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}/images`,
    spaceImageOrder: (businessId: string, spaceId: string) =>
      `/businesses/${id(businessId)}/spaces/${id(spaceId)}/images/order`,
    spaceImage: (businessId: string, spaceId: string, imageId: string) =>
      `/businesses/${id(businessId)}/spaces/${id(spaceId)}/images/${id(imageId)}`,
    resources: (businessId: string, branchId: string) => `/businesses/${id(businessId)}/branches/${id(branchId)}/resources`,
    resource: (businessId: string, resourceId: string) => `/businesses/${id(businessId)}/resources/${id(resourceId)}`,
    branchHours: (businessId: string, branchId: string) => `/businesses/${id(businessId)}/branches/${id(branchId)}/hours`,
    spaceHours: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}/hours`,
    exceptions: (businessId: string, branchId: string) =>
      `/businesses/${id(businessId)}/branches/${id(branchId)}/exceptions`,
    deactivateException: (businessId: string, exceptionId: string) =>
      `/businesses/${id(businessId)}/calendar-exceptions/${id(exceptionId)}/deactivate`,
    policies: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}/policies`,
    pricingRules: (businessId: string, spaceId: string) =>
      `/businesses/${id(businessId)}/spaces/${id(spaceId)}/pricing-rules`,
    endPricingRule: (businessId: string, ruleId: string) => `/businesses/${id(businessId)}/pricing-rules/${id(ruleId)}/end`,
    price: (businessId: string, spaceId: string) => `/businesses/${id(businessId)}/spaces/${id(spaceId)}/price`,
    extras: (businessId: string, branchId: string) => `/businesses/${id(businessId)}/branches/${id(branchId)}/extras`,
    extra: (businessId: string, extraId: string) => `/businesses/${id(businessId)}/extras/${id(extraId)}`,
    extraStatus: (businessId: string, extraId: string) => `/businesses/${id(businessId)}/extras/${id(extraId)}/status`,
    extraStock: (businessId: string, extraId: string) => `/businesses/${id(businessId)}/extras/${id(extraId)}/stock`,
    blocks: (businessId: string) => `/businesses/${id(businessId)}/blocks`,
    branding: (businessId: string) => `/businesses/${id(businessId)}/branding`,
    logo: (businessId: string) => `/businesses/${id(businessId)}/logo`,
    cancelBlock: (businessId: string, blockId: string) => `/businesses/${id(businessId)}/blocks/${id(blockId)}/cancel`,
  },
  // Release 3: guests of a business, their memberships and internal notes, and discount codes.
  customers: {
    list: (businessId: string) => `/businesses/${id(businessId)}/customers`,
    detail: (businessId: string, customerId: string) => `/businesses/${id(businessId)}/customers/${id(customerId)}`,
    notes: (businessId: string, customerId: string) => `/businesses/${id(businessId)}/customers/${id(customerId)}/notes`,
    merge: (businessId: string, customerId: string) => `/businesses/${id(businessId)}/customers/${id(customerId)}/merge`,
    memberships: (businessId: string, customerId: string) =>
      `/businesses/${id(businessId)}/customers/${id(customerId)}/memberships`,
    allMemberships: (businessId: string) => `/businesses/${id(businessId)}/memberships`,
    cancelMembership: (businessId: string, membershipId: string) =>
      `/businesses/${id(businessId)}/memberships/${id(membershipId)}/cancel`,
    vouchers: (businessId: string) => `/businesses/${id(businessId)}/vouchers`,
    voucher: (businessId: string, voucherId: string) => `/businesses/${id(businessId)}/vouchers/${id(voucherId)}`,
  },
  publicVenue: {
    page: (slug: string) => `/venues/${id(slug)}`,
  },
  // Guest booking: no account. The link token in checkout and booking URLs is the guest's key to one booking.
  guest: {
    availability: (spaceId: string) => `/spaces/${id(spaceId)}/availability`,
    quotes: "/quotes",
    contactChecks: "/contact-checks",
    verifyContactCheck: (checkId: string) => `/contact-checks/${id(checkId)}/verify`,
    holds: "/holds",
    checkout: (token: string) => `/checkout/${id(token)}`,
    proofs: (token: string) => `/checkout/${id(token)}/proofs`,
    booking: (token: string) => `/booking-links/${id(token)}`,
    bookingMoney: (token: string) => `/booking-links/${id(token)}/payments`,
    cancelCode: (token: string) => `/booking-links/${id(token)}/cancel-code`,
    cancel: (token: string) => `/booking-links/${id(token)}/cancel`,
    recover: "/booking-links/recover",
    recovered: (checkId: string) => `/booking-links/recover/${id(checkId)}`,
    changeCode: (token: string) => `/booking-links/${id(token)}/change-code`,
    changePreview: (token: string) => `/booking-links/${id(token)}/change-preview`,
    changeRequests: (token: string) => `/booking-links/${id(token)}/change-requests`,
    // Release 2: the waiting list and repeat bookings. Entry and offer tokens come only in the guest's messages.
    waitlistJoin: "/waitlist-entries",
    waitlistEntry: (token: string) => `/waitlist-entries/${id(token)}`,
    waitlistLeave: (token: string) => `/waitlist-entries/${id(token)}/leave`,
    offer: (token: string) => `/waitlist-offers/${id(token)}`,
    offerAction: (token: string, action: "accept" | "decline") => `/waitlist-offers/${id(token)}/${action}`,
    seriesPreview: "/series/preview",
    series: "/series",
    // Release 3: the organizer splits the price from the booking link; each player pays from their share's link.
    split: (token: string) => `/booking-links/${id(token)}/split`,
    splitShare: (token: string, shareId: string, action: "cancel" | "link" | "received") =>
      `/booking-links/${id(token)}/split/${id(shareId)}/${action}`,
    share: (token: string) => `/shares/${id(token)}`,
    shareProof: (token: string) => `/shares/${id(token)}/proof`,
  },
  // Day-to-day work at a business: calendar, front desk, bookings, payments, shifts and reports.
  operations: {
    calendar: (businessId: string) => `/businesses/${id(businessId)}/calendar`,
    calendarStream: (businessId: string) => `/businesses/${id(businessId)}/calendar/stream`,
    frontDesk: (businessId: string) => `/businesses/${id(businessId)}/front-desk`,
    staffBookings: (businessId: string) => `/businesses/${id(businessId)}/bookings`,
    reservations: (businessId: string) => `/businesses/${id(businessId)}/reservations`,
    reservation: (businessId: string, reservationId: string) =>
      `/businesses/${id(businessId)}/reservations/${id(reservationId)}`,
    paymentAttempts: (businessId: string) => `/businesses/${id(businessId)}/payment-attempts`,
    refunds: (businessId: string) => `/businesses/${id(businessId)}/refunds`,
    shifts: (businessId: string) => `/businesses/${id(businessId)}/shifts`,
    currentShift: (businessId: string) => `/businesses/${id(businessId)}/shifts/current`,
    waitlist: (businessId: string) => `/businesses/${id(businessId)}/waitlist`,
    waitlistCancel: (businessId: string, entryId: string) =>
      `/businesses/${id(businessId)}/waitlist/${id(entryId)}/cancel`,
    changeRequests: (businessId: string) => `/businesses/${id(businessId)}/change-requests`,
    changeRequestAction: (businessId: string, changeId: string, action: "approve" | "decline") =>
      `/businesses/${id(businessId)}/change-requests/${id(changeId)}/${action}`,
    scan: (businessId: string) => `/businesses/${id(businessId)}/check-ins/scan`,
    seriesPreview: (businessId: string) => `/businesses/${id(businessId)}/series/preview`,
    series: (businessId: string) => `/businesses/${id(businessId)}/series`,
    seriesDetail: (businessId: string, seriesId: string) => `/businesses/${id(businessId)}/series/${id(seriesId)}`,
    seriesAction: (businessId: string, seriesId: string, action: "cancel" | "move") =>
      `/businesses/${id(businessId)}/series/${id(seriesId)}/${action}`,
    activity: (businessId: string) => `/businesses/${id(businessId)}/activity`,
    bookingShares: (businessId: string, reservationId: string) =>
      `/businesses/${id(businessId)}/bookings/${id(reservationId)}/shares`,
    report: (businessId: string, report: string) => `/businesses/${id(businessId)}/reports/${id(report)}`,
    reportExport: (businessId: string, report: string) => `/businesses/${id(businessId)}/reports/${id(report)}/export`,
  },
  // Booking actions use the guide's /bookings/{id} routes; the API finds the business from the booking.
  bookings: {
    payments: (reservationId: string) => `/bookings/${id(reservationId)}/payments`,
    proofs: (reservationId: string) => `/bookings/${id(reservationId)}/proofs`,
    money: (reservationId: string) => `/bookings/${id(reservationId)}/money`,
    action: (
      reservationId: string,
      action: "check-in" | "complete" | "no-show" | "cancel" | "move" | "extend" | "confirm-exception"
    ) => `/bookings/${id(reservationId)}/${action}`,
    note: (reservationId: string) => `/bookings/${id(reservationId)}/note`,
    history: (reservationId: string) => `/bookings/${id(reservationId)}/history`,
    adjustments: (reservationId: string) => `/bookings/${id(reservationId)}/adjustments`,
    refunds: (reservationId: string) => `/bookings/${id(reservationId)}/refunds`,
  },
  payments: {
    review: (attemptId: string) => `/payment-attempts/${id(attemptId)}/review`,
    proof: (proofId: string) => `/payment-proofs/${id(proofId)}`,
    receipt: (paymentId: string) => `/payments/${id(paymentId)}/receipt`,
    refundAction: (refundId: string, action: "approve" | "reject" | "complete" | "fail") =>
      `/refunds/${id(refundId)}/${action}`,
    closeShift: (shiftId: string) => `/shifts/${id(shiftId)}/close`,
    reviewShift: (shiftId: string) => `/shifts/${id(shiftId)}/review`,
  },
  // Venora Play (Release 4): players and organizers act with their own account; browsing games is public.
  play: {
    profile: "/play/profile",
    games: "/play/games",
    game: (gameId: string) => `/play/games/${id(gameId)}`,
    myGames: "/play/me/games",
    gameAction: (gameId: string, action: "publish" | "pause" | "close" | "cancel" | "join" | "leave" | "returns") =>
      `/play/games/${id(gameId)}/${action}`,
    participantAction: (gameId: string, participantId: string, action: "approve" | "decline" | "remove" | "attendance") =>
      `/play/games/${id(gameId)}/participants/${id(participantId)}/${action}`,
    offerAction: (offerId: string, action: "accept" | "decline") => `/play/offers/${id(offerId)}/${action}`,
    shareAction: (gameId: string, shareId: string, action: "proof" | "sent" | "received") =>
      `/play/games/${id(gameId)}/shares/${id(shareId)}/${action}`,
    returnAction: (returnId: string, action: "complete" | "decline") => `/play/returns/${id(returnId)}/${action}`,
    // Staff: returns of money players paid to the venue.
    staffReturns: (businessId: string) => `/businesses/${id(businessId)}/play/returns`,
    staffReturnAction: (businessId: string, returnId: string, action: "refund" | "decline") =>
      `/businesses/${id(businessId)}/play/returns/${id(returnId)}/${action}`,
  },
  // What the business pays Venora. Separate from guests' rental payments.
  billing: {
    invoices: (businessId: string) => `/businesses/${id(businessId)}/invoices`,
    invoicePayments: (invoiceId: string) => `/invoices/${id(invoiceId)}/payments`,
    proof: (proofId: string) => `/billing-proofs/${id(proofId)}`,
    cancel: (businessId: string) => `/businesses/${id(businessId)}/subscription/cancel`,
    resume: (businessId: string) => `/businesses/${id(businessId)}/subscription/resume`,
    plan: (businessId: string) => `/businesses/${id(businessId)}/subscription/plan`,
    history: (businessId: string) => `/businesses/${id(businessId)}/subscription/history`,
    planChange: (businessId: string) => `/businesses/${id(businessId)}/subscription/plan-change`,
  },
  admin: {
    users: "/admin/users",
    passwordResets: (userId: string) => `/admin/users/${id(userId)}/password-resets`,
    demoRequests: "/admin/demo-requests",
    demoRequestContacted: (requestId: string) => `/admin/demo-requests/${id(requestId)}/contacted`,
    demoRequestDecline: (requestId: string) => `/admin/demo-requests/${id(requestId)}/decline`,
    businesses: "/admin/businesses",
    business: (businessId: string) => `/admin/businesses/${id(businessId)}`,
    ownerInvites: (businessId: string) => `/admin/businesses/${id(businessId)}/invites`,
    ownershipTransfers: (businessId: string) => `/admin/businesses/${id(businessId)}/ownership-transfers`,
    invitations: "/admin/invitations",
    supportCases: "/admin/support-cases",
    openSupportCase: (businessId: string) => `/admin/businesses/${id(businessId)}/support-cases`,
    closeSupportCase: (caseId: string) => `/admin/support-cases/${id(caseId)}/close`,
    invoices: "/admin/invoices",
    subscriptionPayments: "/admin/subscription-payments",
    reviewSubscriptionPayment: (paymentId: string) => `/admin/subscription-payments/${id(paymentId)}/review`,
    suspend: (businessId: string) => `/admin/businesses/${id(businessId)}/subscription/suspend`,
    unsuspend: (businessId: string) => `/admin/businesses/${id(businessId)}/subscription/unsuspend`,
    subscriptionHistory: (businessId: string) => `/admin/businesses/${id(businessId)}/subscription/history`,
  },
} as const
