import { useMutation, useQueryClient } from "@tanstack/react-query"

import { venueKeys } from "@/hooks/queries/venue/venue.keys"
import {
  createAmenity,
  createResource,
  createSpace,
  deleteSpaceImage,
  reorderSpaceImages,
  setSpacePublished,
  setSpaceStatus,
  updateResource,
  updateSpace,
  uploadSpaceImage,
  type ResourceKind,
  type Space,
  type SpaceInput,
  type SpaceStatus,
} from "@/services/venue/space.service"
import { invalidateSetup } from "./invalidate"

function useSpaceSaved(businessId: string) {
  const queryClient = useQueryClient()
  return (space: Space) => {
    queryClient.setQueryData(venueKeys.space(businessId, space.id), space)
    // A new space may create a court section and a category.
    invalidateSetup(
      queryClient,
      businessId,
      venueKeys.spaceLists(businessId),
      venueKeys.resources(businessId, space.branchId),
      venueKeys.categories(businessId)
    )
  }
}

export function useSaveSpace(businessId: string) {
  const onSaved = useSpaceSaved(businessId)
  return useMutation({
    mutationFn: ({ spaceId, input }: { spaceId?: string; input: SpaceInput }) =>
      spaceId ? updateSpace(businessId, spaceId, input) : createSpace(businessId, input),
    onSuccess: onSaved,
  })
}

export function useSetSpaceStatus(businessId: string) {
  const onSaved = useSpaceSaved(businessId)
  return useMutation({
    mutationFn: ({ spaceId, status, reason }: { spaceId: string; status: SpaceStatus; reason?: string }) =>
      setSpaceStatus(businessId, spaceId, status, reason),
    onSuccess: onSaved,
  })
}

export function useSetSpacePublished(businessId: string) {
  const onSaved = useSpaceSaved(businessId)
  return useMutation({
    mutationFn: ({ spaceId, published }: { spaceId: string; published: boolean }) =>
      setSpacePublished(businessId, spaceId, published),
    onSuccess: onSaved,
  })
}

export function useSpaceImages(businessId: string, spaceId: string) {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: venueKeys.space(businessId, spaceId) })
    queryClient.invalidateQueries({ queryKey: venueKeys.spaceLists(businessId) })
  }
  const upload = useMutation({
    mutationFn: ({ file, altText }: { file: File; altText: string }) =>
      uploadSpaceImage(businessId, spaceId, file, altText),
    onSuccess: refresh,
  })
  // The new order shows at once; if the server refuses it, the previous order comes back.
  const reorder = useMutation({
    mutationFn: (imageIds: string[]) => reorderSpaceImages(businessId, spaceId, imageIds),
    onMutate: async (imageIds) => {
      const key = venueKeys.space(businessId, spaceId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Space>(key)
      if (previous) {
        const byId = new Map(previous.images.map((image) => [image.id, image]))
        const images = imageIds.flatMap((id, index) => {
          const image = byId.get(id)
          return image ? [{ ...image, sortOrder: index }] : []
        })
        queryClient.setQueryData<Space>(key, { ...previous, images })
      }
      return { previous }
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(venueKeys.space(businessId, spaceId), context.previous)
    },
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: (imageId: string) => deleteSpaceImage(businessId, spaceId, imageId),
    onSuccess: refresh,
  })
  return { upload, reorder, remove }
}

export function useCreateAmenity(businessId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => createAmenity(businessId, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: venueKeys.amenities(businessId) }),
  })
}

export function useSaveResource(businessId: string, branchId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      change:
        | { name: string; kind: ResourceKind; memberId?: string | null }
        | { resourceId: string; name: string; active: boolean }
    ) =>
      "resourceId" in change
        ? updateResource(businessId, change.resourceId, { name: change.name, active: change.active })
        : createResource(businessId, branchId, { name: change.name, kind: change.kind, memberId: change.memberId }),
    onSuccess: () => invalidateSetup(queryClient, businessId, venueKeys.resources(businessId, branchId)),
  })
}
