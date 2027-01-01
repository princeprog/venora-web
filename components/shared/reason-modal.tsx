"use client"

import { useEffect, useId, useRef, type FormEvent, type ReactNode } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"

/**
 * Confirms an action that Venora records with a reason (reject, deactivate, decline, close). The reason goes into
 * the activity history, so it is required unless `optional` is set.
 */
export function ReasonModal({
  open,
  onClose,
  title,
  description,
  label = "Reason",
  hint,
  confirmLabel,
  destructive = false,
  optional = false,
  maxLength = 500,
  pending,
  error,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  label?: string
  hint?: string
  confirmLabel: string
  destructive?: boolean
  optional?: boolean
  maxLength?: number
  pending: boolean
  error: unknown
  onConfirm: (reason: string) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const fieldId = useId()
  const hintId = useId()
  const errors = formErrors(error)
  const fieldError = Object.values(errors.fields)[0]

  useEffect(() => {
    if (error) focusFirstInvalid(formRef.current)
  }, [error])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onConfirm(String(new FormData(event.currentTarget).get("reason") ?? "").trim())
  }

  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <form ref={formRef} method="post" onSubmit={onSubmit}>
        <FieldGroup>
          <FormAlert message={errors.message} />
          <Field data-invalid={Boolean(fieldError)}>
            <FieldLabel htmlFor={fieldId}>
              {label}
              {optional ? " (optional)" : ""}
            </FieldLabel>
            <Textarea
              id={fieldId}
              name="reason"
              required={!optional}
              maxLength={maxLength}
              rows={3}
              data-autofocus
              aria-invalid={Boolean(fieldError)}
              aria-describedby={hint ? hintId : undefined}
            />
            {hint && <FieldDescription id={hintId}>{hint}</FieldDescription>}
            <FieldError>{fieldError}</FieldError>
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending}>
              {confirmLabel}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </Modal>
  )
}
