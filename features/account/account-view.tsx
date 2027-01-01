"use client"

import { useRef, type FormEvent } from "react"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { PasswordInput } from "@/components/shared/password-input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useChangePassword } from "@/hooks/mutation/account/use-change-password"
import { useUpdateProfile } from "@/hooks/mutation/account/use-update-profile"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"

export function AccountView() {
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <h1 className="text-2xl font-semibold">Your account</h1>
      <ProfileCard />
      <PasswordCard />
    </div>
  )
}

function ProfileCard() {
  const { user } = useWorkspace()
  const update = useUpdateProfile()
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(update.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    update.mutate(
      { name: String(data.get("name")), phone: String(data.get("phone") ?? "") || null },
      {
        onSuccess: () => toast.success("Profile saved."),
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle id="profile-title">Profile</CardTitle>
        <CardDescription>{user.email}</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} method="post" onSubmit={onSubmit} aria-labelledby="profile-title">
          <FieldGroup>
            <FormAlert message={errors.message} />
            <Field data-invalid={Boolean(errors.fields.name)}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input id="name" name="name" autoComplete="name" defaultValue={user.name} maxLength={120} required aria-invalid={Boolean(errors.fields.name)} />
              <FieldError>{errors.fields.name}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.fields.phone)}>
              <FieldLabel htmlFor="phone">Mobile number (optional)</FieldLabel>
              <Input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={user.phone ?? ""} maxLength={40} aria-invalid={Boolean(errors.fields.phone)} />
              <FieldError>{errors.fields.phone}</FieldError>
            </Field>
            <Button type="submit" className="justify-self-start" disabled={update.isPending}>
              Save profile
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}

function PasswordCard() {
  const { user } = useWorkspace()
  const change = useChangePassword()
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(change.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    change.mutate(
      { currentPassword: String(data.get("currentPassword")), newPassword: String(data.get("newPassword")) },
      {
        onSuccess: () => {
          form.reset()
          toast.success("Password changed. Your other devices were signed out.")
        },
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle id="password-title">Change password</CardTitle>
        <CardDescription>This keeps you signed in here and signs out your other devices.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} method="post" onSubmit={onSubmit} aria-labelledby="password-title">
          <FieldGroup>
            <input type="email" name="username" autoComplete="username" value={user.email} readOnly hidden />
            <FormAlert message={errors.message} />
            <Field data-invalid={Boolean(errors.fields.currentPassword)}>
              <FieldLabel htmlFor="current-password">Current password</FieldLabel>
              <PasswordInput id="current-password" name="currentPassword" autoComplete="current-password" required aria-invalid={Boolean(errors.fields.currentPassword)} />
              <FieldError>{errors.fields.currentPassword}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors.fields.newPassword)}>
              <FieldLabel htmlFor="new-password">New password</FieldLabel>
              <PasswordInput id="new-password" name="newPassword" autoComplete="new-password" minLength={10} required aria-invalid={Boolean(errors.fields.newPassword)} aria-describedby="new-password-hint" />
              <FieldDescription id="new-password-hint">At least 10 characters.</FieldDescription>
              <FieldError>{errors.fields.newPassword}</FieldError>
            </Field>
            <Button type="submit" className="justify-self-start" disabled={change.isPending}>
              Change password
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
