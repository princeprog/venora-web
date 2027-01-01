"use client"

import { useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Button } from "@/components/ui/button"
import { CodeEntry } from "@/features/guest/components/code-entry"
import { useStartContactCheck, useVerifyContactCheck } from "@/hooks/mutation/guest/use-booking-steps"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { CheckStarted, CheckVerified, ContactChannel } from "@/services/guest/booking.service"

export type ContactDetails = { name: string; channel: ContactChannel; destination: string }

/**
 * Step 2: the guest's name and an email or mobile number proved with a code. No account is made; the booking link
 * and later cancellations rely on this contact.
 */
export function ContactStep({
  formId,
  slug,
  details,
  onDetails,
  verified,
  onVerified,
  onContinue,
  notice,
}: {
  formId: string
  slug: string
  details: ContactDetails
  onDetails: (details: ContactDetails) => void
  verified: CheckVerified | null
  onVerified: (check: CheckVerified | null) => void
  /** Gets the verified check, so a caller can use it in the same tick it is set. */
  onContinue: (check: CheckVerified) => void
  notice: string | null
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const start = useStartContactCheck(slug)
  const verify = useVerifyContactCheck()
  const [check, setCheck] = useState<CheckStarted | null>(null)
  const errors = formErrors(start.error)

  function update(patch: Partial<ContactDetails>) {
    onDetails({ ...details, ...patch })
  }

  function send() {
    start.mutate(
      { channel: details.channel, destination: details.destination.trim() },
      {
        onSuccess: (started) => {
          verify.reset()
          setCheck(started)
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (verified) onContinue(verified)
    else send()
  }

  function changeContact() {
    onVerified(null)
    setCheck(null)
    start.reset()
    verify.reset()
  }

  const isEmail = details.channel === "email"

  return (
    <div className="grid gap-6">
      <FormAlert message={notice} />
      <form ref={formRef} id={formId} method="post" onSubmit={submit} className="grid gap-4">
        <TextField
          label="Your name"
          name="name"
          required
          maxLength={120}
          autoComplete="name"
          value={details.name}
          onChange={(event) => update({ name: event.currentTarget.value })}
          hint="The name the front desk will look for."
        />

        {verified ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <span>
              <span className="font-medium">Confirmed:</span> {verified.destination}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={changeContact}>
              Use a different {isEmail ? "email" : "number"}
            </Button>
          </div>
        ) : (
          <>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Send my code by</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "email", label: "Email" },
                    { value: "phone", label: "Text message" },
                  ] as const
                ).map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      type="radio"
                      name="channel"
                      value={option.value}
                      checked={details.channel === option.value}
                      onChange={() => {
                        update({ channel: option.value, destination: "" })
                        setCheck(null)
                        start.reset()
                      }}
                      className="size-4"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <TextField
              key={details.channel}
              label={isEmail ? "Email address" : "Mobile number"}
              name="destination"
              type={isEmail ? "email" : "tel"}
              inputMode={isEmail ? "email" : "tel"}
              autoComplete={isEmail ? "email" : "tel"}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              maxLength={120}
              value={details.destination}
              onChange={(event) => update({ destination: event.currentTarget.value })}
              hint={isEmail ? "We send your code and booking link here." : "Such as 0917 123 4567. We text your code and booking link."}
              error={errors.fields.destination}
            />
            <FormAlert message={errors.message} />
            {!check && (
              <Button type="submit" size="lg" disabled={start.isPending}>
                Send code
              </Button>
            )}
          </>
        )}
      </form>

      {check && !verified && (
        <CodeEntry
          destination={check.destination}
          pending={verify.isPending}
          error={verify.error}
          submitLabel="Confirm code"
          onSubmit={(code) =>
            verify.mutate(
              { checkId: check.id, code },
              {
                onSuccess: (result) => {
                  onVerified(result)
                  if (formRef.current?.checkValidity()) onContinue(result)
                  else formRef.current?.reportValidity()
                },
              }
            )
          }
          onResend={send}
          resendPending={start.isPending}
        />
      )}
    </div>
  )
}
