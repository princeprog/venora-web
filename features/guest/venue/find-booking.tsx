"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { CodeEntry } from "@/features/guest/components/code-entry"
import { useCompleteRecovery, useStartRecovery, useVerifyContactCheck } from "@/hooks/mutation/guest/use-booking-steps"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { CheckStarted } from "@/services/guest/booking.service"

/**
 * A lost booking link is replaced after the guest proves the email or phone saved on the booking. The answer is
 * the same whether or not the reference exists, so nobody can probe for bookings.
 */
export function FindBooking({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Find my booking
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Find my booking"
        description="We send a code to the email or mobile number you booked with."
      >
        <FindBookingSteps slug={slug} />
      </Modal>
    </>
  )
}

function FindBookingSteps({ slug }: { slug: string }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const start = useStartRecovery(slug)
  const verify = useVerifyContactCheck()
  const complete = useCompleteRecovery()
  const [reference, setReference] = useState("")
  const [destination, setDestination] = useState("")
  const [check, setCheck] = useState<CheckStarted | null>(null)
  const errors = formErrors(start.error)

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const ref = String(data.get("reference") ?? "").trim().toUpperCase()
    const contact = String(data.get("destination") ?? "").trim()
    setReference(ref)
    setDestination(contact)
    start.mutate(
      { reference: ref, destination: contact },
      { onSuccess: setCheck, onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)) }
    )
  }

  function submitCode(code: string) {
    if (!check) return
    verify.mutate(
      { checkId: check.id, code },
      {
        onSuccess: () =>
          complete.mutate(
            { checkId: check.id, reference },
            { onSuccess: (link) => router.push(`/booking/${encodeURIComponent(link.linkToken)}`) }
          ),
      }
    )
  }

  if (check) {
    return (
      <CodeEntry
        destination={check.destination}
        pending={verify.isPending || complete.isPending || complete.isSuccess}
        error={verify.error ?? complete.error}
        submitLabel="Open my booking"
        onSubmit={submitCode}
        onResend={() => start.mutate({ reference, destination }, { onSuccess: setCheck })}
        resendPending={start.isPending}
      />
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={send} className="grid gap-4">
      <TextField
        label="Booking reference"
        name="reference"
        hint="It starts with VN, such as VN-7K2P9Q. It is in your booking message."
        required
        maxLength={20}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={reference}
        error={errors.fields.reference}
        data-autofocus
      />
      <TextField
        label="Email or mobile number"
        name="destination"
        hint="The one you used when booking."
        required
        maxLength={120}
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={destination}
        error={errors.fields.destination}
      />
      <FormAlert message={errors.message} />
      <Button type="submit" size="lg" disabled={start.isPending}>
        Send code
      </Button>
    </form>
  )
}
