"use client"

import { useRef, useState, type CSSProperties, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { TextAreaField, TextField } from "@/components/shared/form-fields"
import { QueryState } from "@/components/shared/query-state"
import { Button, buttonVariants } from "@/components/ui/button"
import { useRemoveLogo, useSaveBranding, useUploadLogo } from "@/hooks/mutation/customers/use-customer-mutations"
import { useBranding } from "@/hooks/queries/customers/use-customers"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"
import type { Membership } from "@/services/account/account.service"
import type { Branding } from "@/services/venue/branding.service"

const LOGO_TYPES = "image/png,image/jpeg,image/webp"
const MAX_LOGO_BYTES = 2 * 1024 * 1024
const VENORA_BLUE = "#1d4ed8"

/**
 * The booking page's look. Every plan can upload a logo; a color and a welcome message come with the Business plan
 * (the API checks this too). Only the owner changes them.
 */
export function BrandingSection({ business }: { business: Membership }) {
  const branding = useBranding(business.businessId)
  const owner = business.roleKind === "owner"
  return (
    <section aria-labelledby="branding-heading" className="grid gap-4 border-t pt-6">
      <div>
        <h2 id="branding-heading" className="text-lg font-semibold">
          Booking page look
        </h2>
        <p className="text-sm text-muted-foreground">Your logo, color and a short welcome for guests.</p>
      </div>
      {!owner && <p className="rounded-md border bg-muted p-3 text-sm">Only the owner can change the booking page&apos;s look.</p>}
      <QueryState query={branding} label="the booking page look">
        {(b) => (
          <>
            <LogoForm businessId={business.businessId} branding={b} disabled={!owner} />
            <StyleForm businessId={business.businessId} branding={b} disabled={!owner} />
          </>
        )}
      </QueryState>
    </section>
  )
}

function LogoForm({ businessId, branding, disabled }: { businessId: string; branding: Branding; disabled: boolean }) {
  const upload = useUploadLogo(businessId)
  const remove = useRemoveLogo(businessId)
  const [fileError, setFileError] = useState<string | undefined>()
  const errors = formErrors(upload.error ?? remove.error)
  const shown = branding.logoUrl ?? branding.profileLogoUrl

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get("file")
    if (!(file instanceof File) || file.size === 0) {
      setFileError("Choose an image file.")
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setFileError("This image is larger than 2 MB. Choose a smaller one.")
      return
    }
    setFileError(undefined)
    upload.mutate(file, {
      onSuccess: () => {
        form.reset()
        toast.success("Logo uploaded")
      },
    })
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-3 rounded-lg border p-4">
      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-start">
        <legend className="mb-2 text-sm font-medium">Logo</legend>
        <div className="grid size-24 place-items-center overflow-hidden rounded-lg border bg-muted">
          {shown ? (
            // A user upload of any size, shown small; next/image would need its host configured.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Current logo" className="max-h-full max-w-full object-contain" width={96} height={96} />
          ) : (
            <span className="p-2 text-center text-xs text-muted-foreground">No logo</span>
          )}
        </div>
        <div className="grid gap-3">
          <TextField
            label="Upload a logo"
            name="file"
            type="file"
            accept={LOGO_TYPES}
            hint="PNG, JPEG or WebP, up to 2 MB. Every plan can show a logo."
            error={fileError ?? errors.fields.file}
          />
          <FormAlert message={errors.message} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={upload.isPending}>
              {upload.isPending ? "Uploading…" : "Upload logo"}
            </Button>
            {branding.logoUrl && (
              <Button
                type="button"
                variant="outline"
                disabled={remove.isPending}
                onClick={() => remove.mutate(undefined, { onSuccess: () => toast.success("Logo removed") })}
              >
                Remove logo
              </Button>
            )}
          </div>
        </div>
      </fieldset>
    </form>
  )
}

function StyleForm({ businessId, branding, disabled }: { businessId: string; branding: Branding; disabled: boolean }) {
  const formRef = useRef<HTMLFormElement>(null)
  const save = useSaveBranding(businessId)
  const errors = formErrors(save.error)
  const [useColor, setUseColor] = useState(branding.brandColor !== null)
  const [color, setColor] = useState(branding.brandColor ?? VENORA_BLUE)
  const locked = disabled || !branding.customAllowed

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const welcome = String(new FormData(event.currentTarget).get("welcomeText") ?? "").trim()
    save.mutate(
      { brandColor: useColor ? color : null, welcomeText: welcome || null },
      {
        onSuccess: () => toast.success("Booking page look saved"),
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={submit} className="grid gap-3 rounded-lg border p-4">
      <fieldset disabled={locked} className="grid gap-4">
        <legend className="mb-2 text-sm font-medium">Color and welcome</legend>
        {!branding.customAllowed && (
          <p className="text-sm">
            A color and a welcome message come with the Business plan.{" "}
            {!disabled && (
              <Link href="/subscription" className="font-medium underline underline-offset-4">
                See plans
              </Link>
            )}
            {(branding.brandColor || branding.welcomeText) && " What you saved before is kept, but not shown to guests."}
          </p>
        )}
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={useColor} onChange={(event) => setUseColor(event.currentTarget.checked)} className="size-4" />
          Use my own color instead of Venora blue
        </label>
        {useColor && (
          <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-end">
            <TextField
              label="Color"
              name="brandColor"
              type="color"
              value={color}
              onChange={(event) => setColor(event.currentTarget.value)}
              className="w-28"
              hint={color}
              error={errors.fields.brandColor}
            />
            <div style={{ "--brand": color } as CSSProperties} className="grid gap-2" aria-hidden="true">
              <span className="brand-swatch h-3 w-full rounded-full" />
              <span className={`brand-fill ${buttonVariants({ size: "sm" })} pointer-events-none w-fit`}>Book a court</span>
            </div>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          Buttons and highlights use this color with white text, so Venora only accepts colors where white text is easy
          to read.
        </p>
        <TextAreaField
          label="Welcome message"
          name="welcomeText"
          rows={3}
          maxLength={280}
          defaultValue={branding.welcomeText ?? ""}
          hint="Optional. Up to 280 characters, shown at the top of your booking page."
          error={errors.fields.welcomeText}
        />
        <FormAlert message={errors.message} />
        <div>
          <Button type="submit" disabled={save.isPending}>
            Save look
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
