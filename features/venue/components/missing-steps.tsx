import { CircleAlertIcon } from "lucide-react"

import { formErrors, problemList } from "@/lib/form-errors"

/**
 * The API refuses to publish (or to block time over bookings) with a list of what is in the way.
 * Shows the message and the list together, announced once.
 */
export function ProblemWithList({
  error,
  listKey,
  intro,
  describe = (item) => item,
}: {
  error: unknown
  listKey: string
  intro: string
  /** Turns an item, such as a checklist key, into words. */
  describe?: (item: string) => string
}) {
  if (!error) return null
  const items = problemList(error, listKey).map(describe)
  const message = formErrors(error).message
  // Field errors show under their fields; this box is for the list or a message for the whole form.
  if (items.length === 0 && !message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
    >
      <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="grid gap-1">
        <span>{items.length > 0 ? intro : message}</span>
        {items.length > 0 && (
          <ul className="ml-4 list-disc">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
