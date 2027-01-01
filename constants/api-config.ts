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
    blocks: (businessId: string) => `/businesses/${id(businessId)}/blocks`,
    cancelBlock: (businessId: string, blockId: string) => `/businesses/${id(businessId)}/blocks/${id(blockId)}/cancel`,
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
  },
} as const
