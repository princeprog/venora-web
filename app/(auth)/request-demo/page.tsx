import type { Metadata } from "next"

import { DemoRequestForm } from "@/features/demo-request/demo-request-form"

export const metadata: Metadata = { title: "Request a demo" }

export default function RequestDemoPage() {
  return <DemoRequestForm />
}
