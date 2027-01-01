// Business-scoped: every key starts with the business, so switching businesses never mixes data.
// Venue setup changes only through this app's own mutations (and other staff on their screens), so lists stay
// fresh for a minute and every mutation invalidates what it changed plus the setup checklist.
export const venueKeys = {
  all: (businessId: string) => ["business", businessId, "venue"] as const,
  setup: (businessId: string) => [...venueKeys.all(businessId), "setup"] as const,
  profile: (businessId: string) => [...venueKeys.all(businessId), "profile"] as const,
  categories: (businessId: string) => [...venueKeys.all(businessId), "categories"] as const,
  amenities: (businessId: string) => [...venueKeys.all(businessId), "amenities"] as const,
  spaceLists: (businessId: string) => [...venueKeys.all(businessId), "spaces"] as const,
  spaces: (businessId: string, branchId?: string) => [...venueKeys.spaceLists(businessId), branchId ?? "all"] as const,
  space: (businessId: string, spaceId: string) => [...venueKeys.all(businessId), "space", spaceId] as const,
  resources: (businessId: string, branchId: string) => [...venueKeys.all(businessId), "resources", branchId] as const,
  hoursAll: (businessId: string) => [...venueKeys.all(businessId), "hours"] as const,
  hours: (businessId: string, kind: "branch" | "space", id: string, on: string) =>
    [...venueKeys.hoursAll(businessId), kind, id, on] as const,
  exceptionsAll: (businessId: string) => [...venueKeys.all(businessId), "exceptions"] as const,
  exceptions: (businessId: string, branchId: string, from: string, to: string) =>
    [...venueKeys.exceptionsAll(businessId), branchId, from, to] as const,
  blocksAll: (businessId: string) => [...venueKeys.all(businessId), "blocks"] as const,
  blocks: (businessId: string, branchId: string, from: string, to: string) =>
    [...venueKeys.blocksAll(businessId), branchId, from, to] as const,
  policies: (businessId: string, spaceId: string) => [...venueKeys.all(businessId), "policies", spaceId] as const,
  pricingRules: (businessId: string, spaceId: string) =>
    [...venueKeys.all(businessId), "pricing-rules", spaceId] as const,
  price: (businessId: string, spaceId: string, startsAt: string, endsAt: string) =>
    [...venueKeys.all(businessId), "price", spaceId, startsAt, endsAt] as const,
  extrasAll: (businessId: string) => [...venueKeys.all(businessId), "extras"] as const,
  extras: (businessId: string, branchId: string) => [...venueKeys.extrasAll(businessId), branchId] as const,
  stock: (businessId: string, extraId: string) => [...venueKeys.extrasAll(businessId), "stock", extraId] as const,
}
