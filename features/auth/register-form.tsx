"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { PasswordInput } from "@/components/shared/password-input"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useRegister } from "@/hooks/mutation/auth/use-register"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter()
  const register = useRegister()
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(register.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    register.mutate(
      { name: String(data.get("name")), email: String(data.get("email")), password: String(data.get("password")) },
      {
        onSuccess: () => router.replace(next),
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} aria-labelledby="register-title">
      <FieldGroup>
        <div className="space-y-1">
          <h1 id="register-title" className="text-xl font-semibold">
            Create your Venora account
          </h1>
          <p className="text-sm text-muted-foreground">
            You need an account to accept an invitation. An account alone does not give access to any business.
          </p>
        </div>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.name)}>
          <FieldLabel htmlFor="name">Full name</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            enterKeyHint="next"
            maxLength={120}
            required
            aria-invalid={Boolean(errors.fields.name)}
          />
          <FieldError>{errors.fields.name}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            maxLength={254}
            required
            aria-invalid={Boolean(errors.fields.email)}
          />
          <FieldError>{errors.fields.email}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.password)}>
          <FieldLabel htmlFor="new-password">Password</FieldLabel>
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
          <FieldDescription id="password-hint">At least 10 characters.</FieldDescription>
          <FieldError>{errors.fields.password}</FieldError>
        </Field>
        <Button type="submit" size="lg" disabled={register.isPending}>
          {register.isPending && <Spinner aria-hidden="true" />}
          Create account
        </Button>
        <p className="text-sm">
          Already have an account?{" "}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-primary underline underline-offset-4 hover:decoration-2">
            Sign in
          </Link>
        </p>
      </FieldGroup>
    </form>
  )
}
