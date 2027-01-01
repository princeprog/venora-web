// Guest data is keyed by the public space or the booking's link token, never by an account.
export const guestKeys = {
  all: ["guest"] as const,
  availability: (spaceId: string, date: string, durationMin: number) =>
    [...guestKeys.all, "availability", spaceId, date, durationMin] as const,
  booking: (token: string) => [...guestKeys.all, "booking", token] as const,
  money: (token: string) => [...guestKeys.all, "booking", token, "money"] as const,
  waitlistEntry: (token: string) => [...guestKeys.all, "waitlist-entry", token] as const,
  offer: (token: string) => [...guestKeys.all, "offer", token] as const,
  split: (token: string) => [...guestKeys.booking(token), "split"] as const,
  share: (token: string) => [...guestKeys.all, "share", token] as const,
}
