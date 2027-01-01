import { API_ENDPOINTS } from "@/constants/api-config"
import type { PaymentMethod } from "@/services/guest/booking.service"
import type { ShareRecipient } from "@/services/guest/split.service"
import { apiRequest } from "@/services/request/api-request"

export type Skill = "beginner" | "intermediate" | "advanced"
export type GameLevel = "all" | Skill
export type Joining = "open" | "approval"
export type GameState = "draft" | "open" | "paused" | "closed" | "canceled"
export type PlayerState = "requested" | "joined" | "waiting" | "offered" | "left" | "removed" | "declined" | "lapsed"
export type ReturnStatus = "requested" | "refunding" | "completed" | "declined"

/** A Venora account's Play identity. It grants nothing at any venue. */
export type PlayerProfile = {
  id: string
  displayName: string
  skill: Skill | null
  sports: string[]
  homeCity: string | null
}

export type ProfileInput = { displayName: string; skill: Skill | null; sports: string[]; homeCity: string | null }

/** Where a game is played, from its booking. Times are wall-clock values in `timeZone`. */
export type PlayVenue = {
  name: string
  slug: string
  branchName: string
  address: string | null
  timeZone: string
  spaceName: string
}

/** An open game in the list. `myState` is set only in the person's own list. Amounts in centavos. */
export type GameCard = {
  id: string
  state: GameState
  sport: string
  level: GameLevel
  venue: PlayVenue
  date: string
  start: string
  end: string
  startsAt: string
  limit: number
  placesLeft: number
  waiting: number
  share: number
  recipient: ShareRecipient
  joining: Joining
  organizerName: string
  myState: PlayerState | null
}

export type MyGames = { hasProfile: boolean; organizing: GameCard[]; playing: GameCard[] }

export type PlayOffer = { id: string; expiresAt: string }

export type PlayReturn = {
  id: string
  amount: number
  reason: string
  status: ReturnStatus
  note: string | null
  requestedAt: string
  processedAt: string | null
}

export type PlayContribution = {
  id: string
  amount: number
  recipient: ShareRecipient
  state: "submitted" | "confirmed" | "rejected"
  reference: string | null
  sentAt: string
  paidAt: string | null
  returned: PlayReturn | null
}

/** `paymentInstructions`: how to pay the venue, on the player's own open venue share only. */
export type GameShare = {
  id: string
  amountDue: number
  recipient: ShareRecipient
  state: "open" | "under_review" | "paid" | "canceled"
  paymentInstructions: Record<string, string> | null
  notice: string | null
  contributions: PlayContribution[]
}

/** The viewer's own place. `attendance` and `players` only once they have a place. */
export type MyPlace = {
  participantId: string
  state: PlayerState
  exitReason: string | null
  offer: PlayOffer | null
  attendance: string | null
  players: string[]
  shares: GameShare[]
  canAskReturn: boolean
}

export type RosterEntry = {
  id: string
  name: string
  skill: Skill | null
  state: PlayerState
  requestedAt: string
  joinedAt: string | null
  attended: boolean | null
  exitReason: string | null
  offer: PlayOffer | null
  shares: GameShare[]
}

/**
 * The organizer's view: the booking's balance with the venue (only verified venue payments lower it), kept apart
 * from money paid to the organizer and still owed to them.
 */
export type OrganizerPanel = {
  bookingReference: string
  bookingState: string
  total: number
  paidToVenue: number
  balance: number
  receivedByOrganizer: number
  owedToOrganizer: number
  attendance: string | null
  roster: RosterEntry[]
}

export type Game = {
  id: string
  state: GameState
  stateReason: string | null
  sport: string
  level: GameLevel
  limit: number
  placesLeft: number
  waiting: number
  joining: Joining
  terms: string | null
  share: number
  recipient: ShareRecipient
  venue: PlayVenue
  date: string
  start: string
  end: string
  startsAt: string
  organizerName: string
  hasProfile: boolean
  isOrganizer: boolean
  me: MyPlace | null
  organizer: OrganizerPanel | null
}

/** `bookingToken` and `recipient` only when creating; `share` in centavos. */
export type GameInput = {
  bookingToken?: string
  sport: string
  level: GameLevel
  limit: number
  joining: Joining
  terms: string | null
  attendance: string | null
  share: number
  recipient?: ShareRecipient
}

/** A return of money a player paid the venue, for staff. */
export type StaffPlayReturn = {
  id: string
  reservationId: string
  reference: string
  branchId: string
  payerName: string
  paymentId: string
  amount: number
  reason: string
  status: ReturnStatus
  refundId: string | null
  note: string | null
  requestedAt: string
  processedAt: string | null
}

const play = API_ENDPOINTS.play

/** 404 until the person makes one. */
export function getMyProfile(signal?: AbortSignal) {
  return apiRequest<PlayerProfile>(play.profile, { signal })
}

export function saveProfile(input: ProfileInput) {
  return apiRequest<PlayerProfile>(play.profile, { method: "PUT", body: input })
}

/** Open games still ahead; `date` is the day at the venue. */
export function listGames(filters: { sport?: string; date?: string }, signal?: AbortSignal) {
  return apiRequest<GameCard[]>(play.games, { query: filters, signal })
}

export function getGame(gameId: string, signal?: AbortSignal) {
  return apiRequest<Game>(play.game(gameId), { signal })
}

export function getMyGames(signal?: AbortSignal) {
  return apiRequest<MyGames>(play.myGames, { signal })
}

export function createGame(input: GameInput) {
  return apiRequest<Game>(play.games, { method: "POST", body: input })
}

export function updateGame(gameId: string, input: GameInput) {
  return apiRequest<Game>(play.game(gameId), { method: "PATCH", body: input })
}

/** Publish, pause, close or cancel (the organizer), or join and leave (a player). */
export function gameAction(
  gameId: string,
  action: "publish" | "pause" | "close" | "cancel" | "join" | "leave",
  reason?: string
) {
  return apiRequest<Game>(play.gameAction(gameId, action), {
    method: "POST",
    body: reason === undefined ? undefined : { reason: reason || null },
  })
}

export function participantAction(
  gameId: string,
  participantId: string,
  action: "approve" | "decline" | "remove" | "attendance",
  body?: { reason?: string; attended?: boolean }
) {
  return apiRequest<Game>(play.participantAction(gameId, participantId, action), { method: "POST", body })
}

export function answerOffer(offerId: string, answer: "accept" | "decline") {
  return apiRequest<Game>(play.offerAction(offerId, answer), { method: "POST" })
}

/** A venue share's transfer proof; the amount is the share's. The request key makes a retried tap send one. */
export function sendGameProof(
  gameId: string,
  shareId: string,
  input: { method: PaymentMethod; reference: string; file: File },
  requestKey: string
) {
  const body = new FormData()
  body.append("method", input.method)
  body.append("reference", input.reference)
  body.append("file", input.file)
  return apiRequest<Game>(play.shareAction(gameId, shareId, "proof"), { method: "POST", body, requestKey })
}

/** The player reports paying the organizer (`sent`), or the organizer confirms the money arrived (`received`). */
export function organizerShare(gameId: string, shareId: string, action: "sent" | "received", reference?: string) {
  return apiRequest<Game>(play.shareAction(gameId, shareId, action), {
    method: "POST",
    body: { reference: reference || null },
  })
}

export function requestReturn(gameId: string, contributionId: string, reason: string) {
  return apiRequest<Game>(play.gameAction(gameId, "returns"), { method: "POST", body: { contributionId, reason } })
}

/** The organizer settles a return of money paid to them. */
export function settleReturn(returnId: string, outcome: "complete" | "decline", text?: string) {
  return apiRequest<Game>(play.returnAction(returnId, outcome), {
    method: "POST",
    body: outcome === "complete" ? { reference: text || null } : { note: text },
  })
}

export function listStaffReturns(businessId: string, status: string | undefined, signal?: AbortSignal) {
  return apiRequest<StaffPlayReturn[]>(play.staffReturns(businessId), { query: { status }, signal })
}

/** Opens a venue refund of the player's payment; it then waits in the refunds list like any other. */
export function refundPlayReturn(businessId: string, returnId: string, recipientRef: string | undefined, requestKey: string) {
  return apiRequest<StaffPlayReturn>(play.staffReturnAction(businessId, returnId, "refund"), {
    method: "POST",
    body: { recipientRef },
    requestKey,
  })
}

export function declinePlayReturn(businessId: string, returnId: string, note: string) {
  return apiRequest<void>(play.staffReturnAction(businessId, returnId, "decline"), {
    method: "POST",
    body: { note },
  })
}
