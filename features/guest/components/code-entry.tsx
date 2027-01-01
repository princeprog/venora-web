"use client"

import { useEffect, useId, useRef, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formErrors } from "@/lib/form-errors"

type OtpCredential = Credential & { code: string }

/**
 * One field for a 6-digit code sent to the guest. Phones offer the code from the message (one-time-code
 * autofill), and where the WebOTP API exists the code fills in and submits by itself. The listener stops on
 * submit, on a new code, and when the step closes.
 */
export function CodeEntry({
  destination,
  pending,
  error,
  submitLabel = "Verify code",
  onSubmit,
  onResend,
  resendPending,
}: {
  destination: string
  pending: boolean
  error: unknown
  submitLabel?: string
  onSubmit: (code: string) => void
  onResend?: () => void
  resendPending?: boolean
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listener = useRef<AbortController | null>(null)
  const hintId = useId()
  const inputId = useId()
  const errors = formErrors(error)
  const fieldError = errors.fields.code ?? errors.message

  useEffect(() => {
    if (!("OTPCredential" in window)) return
    const controller = new AbortController()
    listener.current = controller
    navigator.credentials
      .get({ otp: { transport: ["sms"] }, signal: controller.signal } as CredentialRequestOptions)
      .then((credential) => {
        const code = (credential as OtpCredential | null)?.code
        if (!code || !inputRef.current) return
        inputRef.current.value = code
        formRef.current?.requestSubmit()
      })
      .catch(() => {
        // Aborted (submitted, new code, closed) or dismissed: the guest types the code instead.
      })
    return () => controller.abort()
    // A new destination means a new code was sent, so listen again.
  }, [destination])

  useEffect(() => {
    if (error) inputRef.current?.focus()
  }, [error])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    listener.current?.abort()
    onSubmit(String(new FormData(event.currentTarget).get("code") ?? "").trim())
  }

  return (
    <form ref={formRef} method="post" onSubmit={submit} className="grid gap-3">
      <div className="grid gap-1.5">
        <label htmlFor={inputId} className="text-sm font-medium">
          Verification code
        </label>
        <p id={hintId} className="text-sm text-muted-foreground">
          Enter the 6-digit code sent to {destination}. It works for 10 minutes.
        </p>
        <Input
          ref={inputRef}
          id={inputId}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          aria-describedby={hintId}
          aria-invalid={Boolean(fieldError)}
          className="h-12 max-w-48 font-mono text-xl tracking-[0.35em]"
        />
      </div>
      <FormAlert message={fieldError} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="lg" disabled={pending}>
          {submitLabel}
        </Button>
        {onResend && (
          <Button type="button" variant="ghost" onClick={onResend} disabled={resendPending}>
            Send a new code
          </Button>
        )}
      </div>
    </form>
  )
}
