import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"

import { operationsKeys } from "@/hooks/queries/operations/operations.keys"
import { playKeys } from "@/hooks/queries/play/play.keys"
import type { PaymentMethod } from "@/services/guest/booking.service"
import {
  answerOffer,
  createGame,
  declinePlayReturn,
  gameAction,
  organizerShare,
  participantAction,
  refundPlayReturn,
  requestReturn,
  saveProfile,
  sendGameProof,
  settleReturn,
  updateGame,
  type Game,
  type GameInput,
  type ProfileInput,
} from "@/services/play/play.service"

/** Every Play action answers with the game: store it, and refresh the lists its places and state appear in. */
function storeGame(queryClient: QueryClient, game: Game) {
  queryClient.setQueryData(playKeys.game(game.id), game)
  void queryClient.invalidateQueries({ queryKey: [...playKeys.all, "games"] })
  void queryClient.invalidateQueries({ queryKey: playKeys.mine() })
}

export function useSaveProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => saveProfile(input),
    onSuccess: (profile) => {
      queryClient.setQueryData(playKeys.profile(), profile)
      // Names show on games and in the lists.
      void queryClient.invalidateQueries({ queryKey: playKeys.all })
    },
  })
}

export function useCreateGame() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GameInput) => createGame(input),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useUpdateGame(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GameInput) => updateGame(gameId, input),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useGameAction(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ action, reason }: { action: Parameters<typeof gameAction>[1]; reason?: string }) =>
      gameAction(gameId, action, reason),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useParticipantAction(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      participantId,
      action,
      reason,
      attended,
    }: {
      participantId: string
      action: "approve" | "decline" | "remove" | "attendance"
      reason?: string
      attended?: boolean
    }) => participantAction(gameId, participantId, action, { reason, attended }),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useAnswerOffer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ offerId, answer }: { offerId: string; answer: "accept" | "decline" }) => answerOffer(offerId, answer),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useSendGameProof(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      shareId,
      input,
      requestKey,
    }: {
      shareId: string
      input: { method: PaymentMethod; reference: string; file: File }
      requestKey: string
    }) => sendGameProof(gameId, shareId, input, requestKey),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

/** Money paid to the organizer never touches the venue, so only Play data changes. */
export function useOrganizerShare(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ shareId, action, reference }: { shareId: string; action: "sent" | "received"; reference?: string }) =>
      organizerShare(gameId, shareId, action, reference),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useRequestReturn(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ contributionId, reason }: { contributionId: string; reason: string }) =>
      requestReturn(gameId, contributionId, reason),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

export function useSettleReturn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ returnId, outcome, text }: { returnId: string; outcome: "complete" | "decline"; text?: string }) =>
      settleReturn(returnId, outcome, text),
    onSuccess: (game) => storeGame(queryClient, game),
  })
}

/** A refund opened here joins the venue's refunds, so the refund lists and the booking's money refresh too. */
export function useStaffPlayReturnAction(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      input: { returnId: string; action: "refund"; recipientRef?: string; requestKey: string } | { returnId: string; action: "decline"; note: string }
    ): Promise<unknown> =>
      input.action === "refund"
        ? refundPlayReturn(businessId, input.returnId, input.recipientRef, input.requestKey)
        : declinePlayReturn(businessId, input.returnId, input.note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["business", businessId, "play-returns"] })
      void queryClient.invalidateQueries({ queryKey: operationsKeys.all(businessId) })
      void queryClient.invalidateQueries({ queryKey: operationsKeys.reports(businessId) })
    },
  })
}
