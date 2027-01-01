"use client"

import Link from "next/link"
import { useRef, type FormEvent } from "react"
import { CircleCheckIcon } from "lucide-react"

import { FormAlert } from "@/components/shared/form-alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useSubmitDemoRequest } from "@/hooks/mutation/demo-request/use-submit-demo-request"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"

export function DemoRequestForm() {
  const submit = useSubmitDemoRequest()
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(submit.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    submit.mutate(
      {
        venueName: text("venueName"),
        contactName: text("contactName"),
        email: text("email"),
        phone: text("phone") || null,
        note: text("note") || null,
      },
      { onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)) }
    )
  }

  if (submit.isSuccess) {
    return (
      <div className="grid gap-4" role="status">
        <CircleCheckIcon aria-hidden="true" className="size-8 text-emerald-600" />
        <h1 className="text-xl font-semibold">Thanks, we have your request</h1>
        <p className="text-sm text-muted-foreground">
          The Venora team will contact you to arrange a demo. If your venue joins, we will send the owner a private
          invitation link. This request does not create an account.
        </p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Back to the home page
        </Link>
      </div>
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} aria-labelledby="demo-title">
      <FieldGroup>
        <div className="grid gap-1">
          <h1 id="demo-title" className="text-xl font-semibold">
            Request a demo
          </h1>
          <p className="text-sm text-muted-foreground">Tell us about your courts. We will reach out to you.</p>
        </div>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.venueName)}>
          <FieldLabel htmlFor="venue-name">Venue name</FieldLabel>
          <Input id="venue-name" name="venueName" autoComplete="organization" maxLength={120} required aria-invalid={Boolean(errors.fields.venueName)} />
          <FieldError>{errors.fields.venueName}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.contactName)}>
          <FieldLabel htmlFor="contact-name">Your name</FieldLabel>
          <Input id="contact-name" name="contactName" autoComplete="name" maxLength={120} required aria-invalid={Boolean(errors.fields.contactName)} />
          <FieldError>{errors.fields.contactName}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="email" maxLength={254} required aria-invalid={Boolean(errors.fields.email)} />
          <FieldError>{errors.fields.email}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.phone)}>
          <FieldLabel htmlFor="phone">Mobile number (optional)</FieldLabel>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} aria-invalid={Boolean(errors.fields.phone)} />
          <FieldError>{errors.fields.phone}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.note)}>
          <FieldLabel htmlFor="note">Anything we should know (optional)</FieldLabel>
          <Textarea id="note" name="note" rows={3} maxLength={2000} aria-invalid={Boolean(errors.fields.note)} aria-describedby="note-hint" />
          <FieldDescription id="note-hint">For example, how many courts you have and which sports.</FieldDescription>
          <FieldError>{errors.fields.note}</FieldError>
        </Field>
        <Button type="submit" disabled={submit.isPending}>
          Send request
        </Button>
      </FieldGroup>
    </form>
  )
}
