// Which business the workspace shows, remembered per browser. Access is still checked by the
// API on every request; this only picks among the person's own memberships.
const KEY = "venora.business"
const listeners = new Set<() => void>()

export function subscribeSelectedBusiness(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function readSelectedBusiness(): string | null {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function writeSelectedBusiness(businessId: string | null) {
  try {
    if (businessId) window.localStorage.setItem(KEY, businessId)
    else window.localStorage.removeItem(KEY)
  } catch {
    // Private mode or storage disabled: the choice lasts for this page only.
  }
  listeners.forEach((listener) => listener())
}
