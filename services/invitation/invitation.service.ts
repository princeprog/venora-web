import { API_ENDPOINTS } from "@/constants/api-config"
import { apiRequest } from "@/services/request/api-request"

export type InvitationStatus = "pending" | "awaiting_approval" | "accepted" | "expired" | "revoked"
export type InvitationPurpose = "first_owner" | "ownership_transfer" | "staff"
export type RoleKind = "owner" | "manager" | "receptionist"

export type Invitation = {
  id: string
  businessId: string
  purpose: InvitationPurpose
  status: InvitationStatus
  inviteeName: string
  email: string | null
  roleId: string
  roleName: string
  roleKind: RoleKind
  branchIds: string[]
  sentAt: string
  expiresAt: string
  /** The signed-in person who accepted the link, waiting for approval. */
  claimedBy: { userId: string; name: string; email: string } | null
  claimedAt: string | null
  decidedAt: string | null
  acceptedMemberId: string | null
  revokedAt: string | null
  replacesId: string | null
}

/** The full link is returned only when it is created or replaced. Share it privately. */
export type IssuedInvitation = { link: string; invitation: Invitation }

export type InvitationPreview = {
  id: string
  businessName: string
  roleName: string
  roleKind: RoleKind
  branches: string[]
  inviteeName: string
  purpose: InvitationPurpose
  status: InvitationStatus
  expiresAt: string
  claimedByYou: boolean
}

export type InvitationEvent = { action: string; actorId: string | null; reason: string | null; occurredAt: string }

export type StaffInviteInput = { inviteeName: string; email?: string | null; roleId: string; branchIds: string[] }
export type OwnerInviteInput = { inviteeName: string; email?: string | null }
export type TransferInput = OwnerInviteInput & { reason: string }

export function previewInvitation(token: string, signal?: AbortSignal) {
  return apiRequest<InvitationPreview>(API_ENDPOINTS.invitations.preview, { query: { token }, signal })
}

/** Claims the link for the signed-in person. Access starts only after the inviter approves. */
export function acceptInvitation(token: string) {
  return apiRequest<Invitation>(API_ENDPOINTS.invitations.accept, { method: "POST", body: { token } })
}

export function approveInvitation(invitationId: string) {
  return apiRequest<Invitation>(API_ENDPOINTS.invitations.approve(invitationId), { method: "POST" })
}

export function rejectInvitation(invitationId: string, reason: string) {
  return apiRequest<Invitation>(API_ENDPOINTS.invitations.reject(invitationId), { method: "POST", body: { reason } })
}

/** Replaces an unused link; the old one stops working. Nothing is sent. */
export function resendInvitation(invitationId: string) {
  return apiRequest<IssuedInvitation>(API_ENDPOINTS.invitations.resend(invitationId), { method: "POST" })
}

export function revokeInvitation(invitationId: string, reason?: string) {
  return apiRequest<Invitation>(API_ENDPOINTS.invitations.revoke(invitationId), {
    method: "POST",
    body: { reason: reason || null },
  })
}

export function invitationEvents(invitationId: string, signal?: AbortSignal) {
  return apiRequest<InvitationEvent[]>(API_ENDPOINTS.invitations.events(invitationId), { signal })
}

export function listStaffInvitations(businessId: string, signal?: AbortSignal) {
  return apiRequest<Invitation[]>(API_ENDPOINTS.businesses.staffInvites(businessId), { signal })
}

export function inviteStaff(businessId: string, input: StaffInviteInput) {
  return apiRequest<IssuedInvitation>(API_ENDPOINTS.businesses.staffInvites(businessId), {
    method: "POST",
    body: input,
  })
}

export function listOwnerInvitations(
  filter: { businessId?: string; openOnly: boolean },
  signal?: AbortSignal
) {
  return apiRequest<Invitation[]>(API_ENDPOINTS.admin.invitations, { query: filter, signal })
}

export function inviteOwner(businessId: string, input: OwnerInviteInput) {
  return apiRequest<IssuedInvitation>(API_ENDPOINTS.admin.ownerInvites(businessId), { method: "POST", body: input })
}

export function startOwnershipTransfer(businessId: string, input: TransferInput) {
  return apiRequest<IssuedInvitation>(API_ENDPOINTS.admin.ownershipTransfers(businessId), {
    method: "POST",
    body: input,
  })
}
