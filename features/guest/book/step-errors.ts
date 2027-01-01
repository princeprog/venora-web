import { formErrors } from "@/lib/form-errors"

/** One line for a failed request: the API's message, or a plain note when Venora could not be reached. */
export function formatErrors(error: unknown): string | null {
  const errors = formErrors(error)
  return errors.message ?? Object.values(errors.fields)[0] ?? null
}
