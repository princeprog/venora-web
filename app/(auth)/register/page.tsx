import type { Metadata } from "next"

import { RegisterForm } from "@/features/auth/register-form"
import { safeNext } from "@/lib/safe-next"

export const metadata: Metadata = { title: "Create an account" }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return <RegisterForm next={safeNext(next)} />
}
