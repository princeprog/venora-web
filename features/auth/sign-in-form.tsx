"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { PasswordInput } from "@/components/shared/password-input"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useSignIn } from "@/hooks/mutation/auth/use-sign-in"
import { useMe } from "@/hooks/queries/account/use-me"
import { focusFirstInvalid, formErrors } from "@/lib/form-errors"

export function SignInForm({ next }: { next: string }) {
  const router = useRouter()
  const me = useMe()
  const signIn = useSignIn()
  const formRef = useRef<HTMLFormElement>(null)
  const errors = formErrors(signIn.error)

  useEffect(() => {
    if (me.data) router.replace(next)
  }, [me.data, next, router])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    signIn.mutate(
      { email: String(data.get("email")), password: String(data.get("password")) },
      {
        onSuccess: () => router.replace(next),
        onError: () => requestAnimationFrame(() => focusFirstInvalid(formRef.current)),
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} aria-labelledby="sign-in-title">
      <FieldGroup>
        <h1 id="sign-in-title" className="text-xl font-semibold">
          Sign in to Venora
        </h1>
        <FormAlert message={errors.message} />
        <Field data-invalid={Boolean(errors.fields.email)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            aria-invalid={Boolean(errors.fields.email)}
            aria-describedby={errors.fields.email ? "email-error" : undefined}
          />
          <FieldError id="email-error">{errors.fields.email}</FieldError>
        </Field>
        <Field data-invalid={Boolean(errors.fields.password)}>
          <FieldLabel htmlFor="current-password">Password</FieldLabel>
          <PasswordInput
            id="current-password"
            name="password"
            autoComplete="current-password"
            enterKeyHint="done"
            required
            aria-invalid={Boolean(errors.fields.password)}
          />
          <FieldError>{errors.fields.password}</FieldError>
        </Field>
        <Button type="submit" size="lg" disabled={signIn.isPending}>
          {signIn.isPending && <Spinner aria-hidden="true" />}
          Sign in
        </Button>
        <p className="text-sm text-muted-foreground">
          Forgot your password? Ask the Venora team for a reset link; they confirm who you are first.
        </p>
        <p className="text-sm">
          New here?{" "}
          <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-medium text-primary underline underline-offset-4 hover:decoration-2">
            Create an account
          </Link>
        </p>
      </FieldGroup>
    </form>
  )
}
