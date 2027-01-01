"use client"

import { useRouter } from "next/navigation"
import { useRef, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { PasswordInput } from "@/components/shared/password-input"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useResetPassword } from "@/hooks/mutation/auth/use-reset-password"
import { usePasswordResetPreview } from "@/hooks/queries/account/use-password-reset-preview"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const preview = usePasswordResetPreview(token)
  const reset = useResetPassword(token)
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(reset.error)

  if (preview.isPending) return <Skeleton className="h-40" />
  if (preview.isError) {
    return (
      <div className="space-y-2">
        <h1 className="text-xl font-semibold">This reset link cannot be used</h1>
        <p className="text-sm text-muted-foreground">
          It may have expired, been used already or been replaced by a newer link. Ask the Venora team for a new one.
        </p>
      </div>
    )
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get("password"))
    reset.mutate(password, {
      onSuccess: () => {
        toast.success("Your password is changed. Other devices were signed out.")
        router.replace("/dashboard")
      },
      onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
    })
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} aria-labelledby="reset-title">
      <FieldGroup>
        <div className="space-y-1">
          <h1 id="reset-title" className="text-xl font-semibold">
            Set a new password
          </h1>
          <p className="text-sm text-muted-foreground">For {preview.data.email}</p>
        </div>
        {/* Lets password managers save the new password against the right account. */}
        <input type="email" name="username" autoComplete="username" value={preview.data.email} readOnly hidden />
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.password)}>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <PasswordInput
            id="new-password"
            name="password"
            autoComplete="new-password"
            enterKeyHint="done"
            minLength={10}
            required
            aria-invalid={Boolean(errors.fields.password)}
            aria-describedby="password-hint"
          />
          <FieldDescription id="password-hint">At least 10 characters. You will be signed out everywhere else.</FieldDescription>
          <FieldError>{errors.fields.password}</FieldError>
        </Field>
        <Button type="submit" size="lg" disabled={reset.isPending}>
          {reset.isPending && <Spinner aria-hidden="true" />}
          Set new password
        </Button>
      </FieldGroup>
    </form>
  )
}
