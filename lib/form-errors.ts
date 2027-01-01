import { isApiError } from "@/services/request/api-request"

export type FormErrors = { fields: Record<string, string>; message: string | null }

/**
 * Splits a failed request into field messages (invalid input) and one message for the form.
 * Network failures get a plain explanation instead of a browser error string.
 */
export function formErrors(error: unknown): FormErrors {
  if (!error) return { fields: {}, message: null }
  if (isApiError(error)) {
    const fields = error.fieldErrors
    const hasFields = Object.keys(fields).length > 0
    return { fields, message: hasFields ? null : error.message }
  }
  return { fields: {}, message: "Venora could not be reached. Check your connection and try again." }
}

/** After a failed submit, move focus to the first field the server rejected. */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

/** A list the API adds to a conflict, such as `missing` (setup steps) or `references` (bookings in the way). */
export function problemList(error: unknown, key: string): string[] {
  const value = isApiError(error) ? error.problem?.[key] : undefined
  return Array.isArray(value) ? value.map(String) : []
}
