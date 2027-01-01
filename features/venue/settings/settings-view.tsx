"use client"

import { useRef, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { SelectField, TextAreaField, TextField } from "@/components/shared/form-fields"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useUpdateVenueProfile } from "@/hooks/mutation/venue/use-setup-mutations"
import { useBusinessProfile } from "@/hooks/queries/venue/use-setup"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import { VENUE_TYPES } from "@/lib/labels"
import type { Membership } from "@/services/account/account.service"
import type { Business, PaymentInstructions, VenueContact } from "@/services/business/business.service"
import { BrandingSection } from "./branding-section"

export function SettingsScreen() {
  return (
    <RequirePermission permission="venue.manage">
      {(business) => <SettingsView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

function SettingsView({ business }: { business: Membership }) {
  const profile = useBusinessProfile(business.businessId)
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader
        title="Settings"
        description="Your venue's name, contact details and how guests pay you. Guests see these on the booking page."
      />
      <QueryState query={profile} label="the venue profile">
        {(loaded) => <ProfileForm business={loaded} canEdit={business.allBranches} />}
      </QueryState>
      <BrandingSection business={business} />
    </div>
  )
}

function text(value: unknown): string {
  return typeof value === "string" ? value : ""
}

/** Only filled lines are kept; Venora reads an empty object as "not set". */
function compact<T extends Record<string, string>>(values: T): Partial<T> {
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v)) as Partial<T>
}

/** The API replaces the whole profile, so every field is sent, changed or not. Only the owner may save it. */
function ProfileForm({ business, canEdit }: { business: Business; canEdit: boolean }) {
  const update = useUpdateVenueProfile(business.id)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(update.error)
  const contact = business.contact ?? {}
  const payments = business.paymentInstructions ?? {}

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = (name: string) => String(data.get(name) ?? "").trim()
    const paymentInstructions = compact<Required<PaymentInstructions>>({
      gcash: value("gcash"),
      maya: value("maya"),
      bank: value("bank"),
      cash: value("cash"),
      notes: value("notes"),
    })
    update.mutate(
      {
        name: value("name"),
        type: value("type"),
        contact: compact<Required<VenueContact>>({
          phone: value("phone"),
          email: value("email"),
          address: value("address"),
          facebook: value("facebook"),
        }),
        paymentInstructions: Object.keys(paymentInstructions).length ? paymentInstructions : null,
        logoUrl: business.logoUrl,
      },
      {
        onSuccess: () => toast.success("Settings saved."),
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit}>
      <fieldset disabled={!canEdit} className="grid gap-8">
        {!canEdit && (
          <p className="rounded-md border bg-muted p-3 text-sm">Only the owner can change these settings.</p>
        )}
        <FormAlert message={errors.message} />
        <section aria-labelledby="profile-heading" className="grid gap-4">
          <h2 id="profile-heading" className="text-lg font-semibold">
            Venue
          </h2>
          <FieldGroup>
            <TextField
              label="Venue name"
              name="name"
              defaultValue={business.name}
              autoComplete="organization"
              maxLength={120}
              required
              error={errors.fields.name}
            />
            <SelectField
              label="Type"
              name="type"
              defaultValue={business.type}
              options={VENUE_TYPES}
              error={errors.fields.type}
            />
            <p className="text-sm text-muted-foreground">
              Booking page address: <span className="font-medium">/b/{business.slug}</span>
            </p>
          </FieldGroup>
        </section>
        <section aria-labelledby="contact-heading" className="grid gap-4">
          <div>
            <h2 id="contact-heading" className="text-lg font-semibold">
              Contact details
            </h2>
            <p className="text-sm text-muted-foreground">Add at least one way for guests to reach you.</p>
          </div>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Phone"
                name="phone"
                type="tel"
                defaultValue={text(contact.phone)}
                autoComplete="tel"
                maxLength={40}
                error={errors.fields["contact.phone"]}
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                defaultValue={text(contact.email)}
                autoComplete="email"
                maxLength={254}
                error={errors.fields["contact.email"]}
              />
            </div>
            <TextAreaField
              label="Address"
              name="address"
              defaultValue={text(contact.address)}
              autoComplete="street-address"
              rows={2}
              maxLength={300}
              error={errors.fields["contact.address"]}
            />
            <TextField
              label="Facebook page"
              name="facebook"
              type="url"
              defaultValue={text(contact.facebook)}
              autoComplete="url"
              placeholder="https://facebook.com/yourvenue"
              maxLength={300}
              error={errors.fields["contact.facebook"]}
            />
          </FieldGroup>
        </section>
        <section id="payments" aria-labelledby="payments-heading" className="grid gap-4">
          <div>
            <h2 id="payments-heading" className="text-lg font-semibold">
              How guests pay you
            </h2>
            <p className="max-w-prose text-sm text-muted-foreground">
              Shown at checkout. Guests send the deposit and upload proof; your staff check it arrived before confirming.
              Fill in the methods you accept.
            </p>
          </div>
          <FieldGroup>
            <TextField
              label="GCash"
              name="gcash"
              defaultValue={text(payments.gcash)}
              autoComplete="off"
              maxLength={200}
              hint="Number and account name, for example 0917 123 4567, Juan Dela Cruz."
              error={errors.fields["paymentInstructions.gcash"]}
            />
            <TextField
              label="Maya"
              name="maya"
              defaultValue={text(payments.maya)}
              autoComplete="off"
              maxLength={200}
              error={errors.fields["paymentInstructions.maya"]}
            />
            <TextAreaField
              label="Bank transfer"
              name="bank"
              defaultValue={text(payments.bank)}
              rows={2}
              maxLength={300}
              hint="Bank, account name and number."
              error={errors.fields["paymentInstructions.bank"]}
            />
            <TextField
              label="Cash"
              name="cash"
              defaultValue={text(payments.cash)}
              autoComplete="off"
              maxLength={200}
              hint="For example Pay at the front desk."
              error={errors.fields["paymentInstructions.cash"]}
            />
            <TextAreaField
              label="Notes for guests"
              name="notes"
              defaultValue={text(payments.notes)}
              rows={2}
              maxLength={500}
              error={errors.fields["paymentInstructions.notes"]}
            />
          </FieldGroup>
        </section>
        {canEdit && (
          <div>
            <Button type="submit" disabled={update.isPending}>
              Save settings
            </Button>
          </div>
        )}
      </fieldset>
    </form>
  )
}
