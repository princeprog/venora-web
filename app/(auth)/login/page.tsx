import type { Metadata } from "next"

import { SignInForm } from "@/features/auth/sign-in-form"
import { safeNext } from "@/lib/safe-next"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return <SignInForm next={safeNext(next)} />
}
