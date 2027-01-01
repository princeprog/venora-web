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
